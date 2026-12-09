const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function loadTypeScriptModule(relativePath, imports = {}) {
  const filename = path.join(root, relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const module = { exports: {} };
  const localRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
      return imports[specifier];
    }
    return require(specifier);
  };
  new Function('require', 'module', 'exports', compiled)(
    localRequire,
    module,
    module.exports
  );
  return module.exports;
}

function assertTest(condition, description) {
  assert(condition, description);
  console.log(`[PASS] ${description}`);
}

async function run() {
  const schema = read('prisma/schema.prisma');
  const migration = read(
    'prisma/migrations/20261205120000_add_api_rate_limit/migration.sql'
  );
  const existingMigrationFiles = fs
    .readdirSync(path.join(root, 'prisma/migrations'))
    .filter((name) => name !== '20261205120000_add_api_rate_limit')
    .map((name) => path.join(root, 'prisma/migrations', name, 'migration.sql'))
    .filter((filename) => fs.existsSync(filename));

  assertTest(
    /model ApiRateLimit\s*\{[\s\S]*?ip\s+String[\s\S]*?endpoint\s+String[\s\S]*?count\s+Int\s+@default\(1\)[\s\S]*?expiresAt\s+DateTime[\s\S]*?@@id\(\[ip,\s*endpoint\]\)/.test(schema),
    'Prisma schema defines the composite rate-limit key and fields used by the service'
  );
  assertTest(
    /CREATE TABLE IF NOT EXISTS "ApiRateLimit"/.test(migration) &&
      /"ip" TEXT NOT NULL/.test(migration) &&
      /"endpoint" TEXT NOT NULL/.test(migration) &&
      /"count" INTEGER NOT NULL DEFAULT 1/.test(migration) &&
      /"expiresAt" TIMESTAMP\(3\) NOT NULL/.test(migration) &&
      /PRIMARY KEY \("ip", "endpoint"\)/.test(migration),
    'Migration creates the exact table shape required by the upsert'
  );
  assertTest(
    /CREATE INDEX IF NOT EXISTS "ApiRateLimit_expiresAt_idx"/.test(migration) &&
      !/\bDROP\s+TABLE\b|\bDELETE\s+FROM\b/i.test(migration),
    'Migration adds an expiration index without deleting existing rate-limit records'
  );
  assertTest(
    existingMigrationFiles.every((filename) => !read(path.relative(root, filename)).includes('"ApiRateLimit"')),
    'Earlier migrations do not already create a conflicting rate-limit table'
  );

  const records = new Map();
  let lastQuery = '';
  const prismaMock = {
    $queryRawUnsafe: async (query, ip, endpoint, expiresAt) => {
      lastQuery = query;
      const key = `${ip}\u0000${endpoint}`;
      const now = Date.now();
      const existing = records.get(key);
      const expired = existing && existing.expiresAt.getTime() < now;
      const record = {
        count: existing && !expired ? existing.count + 1 : 1,
        expiresAt: existing && !expired ? existing.expiresAt : expiresAt,
      };
      records.set(key, record);
      return [{ ...record }];
    },
  };
  const rateLimiter = loadTypeScriptModule('backend/services/rateLimiter.ts', {
    '../db/client': { default: prismaMock },
  });

  const realDateNow = Date.now;
  let now = realDateNow();
  Date.now = () => now;
  try {
    const first = await rateLimiter.checkDistributedRateLimit('192.0.2.1', 'test');
    const firstRecord = records.get('192.0.2.1\u0000test');
    assertTest(first.count === 1 && firstRecord.count === 1, 'First request creates a rate-limit record');
    assertTest(
      firstRecord.expiresAt.getTime() === now + 60_000,
      'New records expire after the configured 60-second window'
    );

    now = firstRecord.expiresAt.getTime() + 1;
    const afterExpiry = await rateLimiter.checkDistributedRateLimit('192.0.2.1', 'test');
    assertTest(
      afterExpiry.allowed && afterExpiry.count === 1,
      'Expired records reset and permit a new request window'
    );

    records.clear();
    now = realDateNow();
    const concurrent = await Promise.all(
      Array.from({ length: 65 }, () =>
        rateLimiter.checkDistributedRateLimit('198.51.100.5', 'concurrent-test')
      )
    );
    const allowed = concurrent.filter((result) => result.allowed).length;
    const rejected = concurrent.filter((result) => !result.allowed).length;
    const concurrentRecord = records.get('198.51.100.5\u0000concurrent-test');
    assertTest(
      allowed === 60 && rejected === 5 && concurrentRecord.count === 65,
      'Concurrent requests enforce the 60-request limit through the atomic upsert contract'
    );
    assertTest(
      lastQuery.includes('ON CONFLICT ("ip", "endpoint")'),
      'Runtime SQL atomically upserts against the composite schema key'
    );
  } finally {
    Date.now = realDateNow;
  }

  const originalVercel = process.env.VERCEL;
  delete process.env.VERCEL;
  try {
    const spoofedHeaders = new Request('https://hia.example/api/auth/login', {
      headers: {
        'x-forwarded-for': '203.0.113.1',
        'x-real-ip': '203.0.113.2',
      },
    });
    const changedSpoofedHeaders = new Request('https://hia.example/api/auth/login', {
      headers: {
        'x-forwarded-for': '198.51.100.88',
        'x-real-ip': '198.51.100.89',
      },
    });
    assertTest(
      rateLimiter.getTrustedClientIp(spoofedHeaders) ===
        rateLimiter.getTrustedClientIp(changedSpoofedHeaders),
      'Client-supplied forwarding headers cannot change the rate-limit identity outside Vercel'
    );

    process.env.VERCEL = '1';
    const vercelRequest = new Request('https://hia.example/api/auth/login', {
      headers: { 'x-forwarded-for': '203.0.113.7', 'x-real-ip': '198.51.100.1' },
    });
    const invalidVercelRequest = new Request('https://hia.example/api/auth/login', {
      headers: { 'x-forwarded-for': '203.0.113.7, 198.51.100.1' },
    });
    assertTest(
      rateLimiter.getTrustedClientIp(vercelRequest) === '203.0.113.7' &&
        rateLimiter.getTrustedClientIp(invalidVercelRequest) === 'unknown',
      'Vercel identity accepts only its single validated platform-forwarded address'
    );
  } finally {
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
  }

  const authRouteFiles = [
    ['src/app/api/auth/register/route.ts', 'register'],
    ['src/app/api/auth/login/route.ts', 'login'],
    ['src/app/api/auth/forgot-password/route.ts', 'forgot-password'],
    ['src/app/api/auth/reset-password/route.ts', 'reset-password'],
    ['src/app/api/auth/verify/route.ts', 'verify'],
    ['src/app/api/auth/password-setup/route.ts', 'password-setup'],
    ['src/app/api/auth/resend-verification/route.ts', 'resend-verification'],
  ];
  for (const [filename, endpoint] of authRouteFiles) {
    const source = read(filename);
    const limiterCall = source.indexOf(`authRateLimit(req, '${endpoint}')`);
    const bodyRead = source.indexOf('req.json()');
    assertTest(
      source.includes("from '@/backend/services/authRateLimit'") &&
        limiterCall >= 0 &&
        (bodyRead < 0 || limiterCall < bodyRead),
      `${endpoint} rate-limits before reading client-supplied request identifiers`
    );
  }

  const authRateLimiter = read('backend/services/authRateLimit.ts');
  const translateRoute = read('src/app/api/translate/route.ts');
  const uploadRoute = read('src/app/api/applications/documents/upload/route.ts');
  assertTest(
    authRateLimiter.includes('getTrustedClientIp(request)') &&
      translateRoute.includes('getTrustedClientIp(request)') &&
      uploadRoute.includes('getTrustedClientIp(request)'),
    'Authentication, translation, and document upload use the shared trusted client IP resolver'
  );
  assertTest(
    !authRateLimiter.includes('x-real-ip') &&
      !translateRoute.includes('x-real-ip') &&
      !uploadRoute.includes('x-real-ip'),
    'Rate-limited routes no longer trust the client-controlled x-real-ip header'
  );

  let authLimitResult = { allowed: true, count: 1 };
  const authLimitCalls = [];
  const authRateLimit = loadTypeScriptModule('backend/services/authRateLimit.ts', {
    'server-only': {},
    'next/server': {
      NextResponse: {
        json: (body, options) => ({ body, ...options }),
      },
    },
    './rateLimiter': {
      getTrustedClientIp: rateLimiter.getTrustedClientIp,
      checkDistributedRateLimit: async (clientKey, endpoint) => {
        authLimitCalls.push({ clientKey, endpoint });
        return authLimitResult;
      },
    },
  }).authRateLimit;
  const authRequest = new Request('https://hia.example/api/auth/login', {
    headers: { 'x-forwarded-for': '203.0.113.99' },
  });
  const allowedAuthResponse = await authRateLimit(authRequest, 'login');
  assertTest(
    allowedAuthResponse === null &&
      authLimitCalls[0].clientKey === 'login:unknown' &&
      authLimitCalls[0].endpoint === 'auth',
    'Authentication rate-limit integration uses a server-selected endpoint and trusted identity'
  );
  authLimitResult = { allowed: false, count: 61, retryAfter: 17 };
  const limitedAuthResponse = await authRateLimit(authRequest, 'login');
  assertTest(
    limitedAuthResponse.status === 429 &&
      limitedAuthResponse.headers['Retry-After'] === '17',
    'Authentication rate-limit integration returns 429 with the window retry time'
  );

  console.log(
    'RATE-LIMIT TESTS PASSED (mocked SQL/service tests; no database connection used)'
  );
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
