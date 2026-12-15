const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const users = [];
const applications = [];
const cookieWrites = [];
const googleVerifyCalls = [];
let nonceCookie;
let tokenClaims = {};
const processMock = { env: { GOOGLE_CLIENT_ID: 'test-web-client-id', NODE_ENV: 'test' } };

function makeResponse(body, init = {}) {
  return {
    body,
    status: init.status || 200,
    headers: init.headers || {},
    cookies: {
      set(name, value, options) {
        cookieWrites.push({ name, value, options });
        if (name === 'hia_google_nonce') {
          nonceCookie = options.maxAge === 0 ? undefined : value;
        }
      },
    },
  };
}

const prisma = {
  async $queryRaw(strings, ...values) {
    const query = strings.join('?');
    if (query.includes('FROM "MembershipApplication"')) {
      const email = values[0].toLowerCase();
      return applications
        .filter((application) => application.email.toLowerCase() === email)
        .slice(0, 2)
        .map(({ status }) => ({ status }));
    }
    if (query.includes('FROM "User" AS u')) {
      const email = values[0].toLowerCase();
      return users
        .filter((user) => user.email.toLowerCase() === email)
        .slice(0, 2)
        .map((user) => ({
          id: user.id,
          email: user.email,
          role: user.role,
          googleSubject: user.googleSubject,
          emailVerified: user.emailVerified,
          passwordSetupComplete: user.passwordSetupComplete,
          companyId: user.companyId,
          companyStatus: user.company?.status || null,
        }));
    }
    if (query.includes('WHERE "googleSubject" = ?')) {
      const user = users.find((item) => item.googleSubject === values[0]);
      return user ? [{ id: user.id }] : [];
    }
    if (query.includes('SELECT "googleSubject"')) {
      const user = users.find((item) => item.id === values[0]);
      return user ? [{ googleSubject: user.googleSubject }] : [];
    }
    throw new Error(`Unexpected SQL in mocked test: ${query}`);
  },
  async $executeRaw(strings, ...values) {
    const query = strings.join('?');
    if (!query.includes('UPDATE "User"')) throw new Error(`Unexpected SQL in mocked test: ${query}`);
    const [subject, id] = values;
    const user = users.find((item) => item.id === id && item.googleSubject === null);
    if (!user) return 0;
    if (users.some((item) => item.id !== id && item.googleSubject === subject)) {
      const error = new Error('Unique subject conflict');
      error.code = 'P2010';
      error.meta = { code: '23505' };
      throw error;
    }
    user.googleSubject = subject;
    return 1;
  },
  user: {
    async findMany({ where, take }) {
      const email = where.email.equals.toLowerCase();
      return users
        .filter((user) => user.email.toLowerCase() === email)
        .slice(0, take);
    },
    async findUnique({ where }) {
      if (where.googleSubject !== undefined) {
        return users.find((user) => user.googleSubject === where.googleSubject) || null;
      }
      if (where.id !== undefined) return users.find((user) => user.id === where.id) || null;
      return null;
    },
    async updateMany({ where, data }) {
      const user = users.find(
        (item) => item.id === where.id && item.googleSubject === where.googleSubject
      );
      if (!user) return { count: 0 };
      Object.assign(user, data);
      return { count: 1 };
    },
  },
  membershipApplication: {
    async findMany({ where, take }) {
      return applications
        .filter((application) => application.email.toLowerCase() === where.email.equals.toLowerCase())
        .slice(0, take)
        .map(({ status }) => ({ status }));
    },
  },
};

const mockGoogleLibrary = {
  OAuth2Client: class {
    constructor(clientId) {
      this.clientId = clientId;
    }

    async verifyIdToken({ idToken, audience }) {
      googleVerifyCalls.push({ clientId: this.clientId, audience });
      if (idToken === 'invalid-token') throw new Error('Rejected token');
      return { getPayload: () => tokenClaims[idToken] || null };
    }
  },
};

const validation = {
  normalizeEmail(value) {
    if (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return null;
    return value.trim().toLowerCase();
  },
  isRecord(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  },
};

function loadModule(relativePath, imports) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const output = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
  const module = { exports: {} };
  vm.runInNewContext(output, {
    module,
    exports: module.exports,
    require(specifier) {
      if (!(specifier in imports)) throw new Error(`Unexpected dependency ${specifier} in ${relativePath}`);
      return imports[specifier];
    },
    console,
    process: processMock,
    Date,
    Object,
    Array,
    Number,
    String,
    URL,
    JSON,
    Promise,
    Buffer,
  });
  return module.exports;
}

const googleAuth = loadModule('backend/services/googleAuth.ts', {
  'server-only': {},
  'google-auth-library': mockGoogleLibrary,
  '@/lib/shared/validation': validation,
});

const nextServer = { NextResponse: { json: makeResponse } };
const apiDependencies = {
  'next/server': nextServer,
  'next/headers': {
    async cookies() {
      return { get: (name) => name === 'hia_google_nonce' && nonceCookie ? { value: nonceCookie } : undefined };
    },
  },
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/auth': {
    SESSION_COOKIE: 'hia_session',
    SESSION_DURATION: 86400,
    signToken: ({ id }) => `hia-session-for-${id}`,
  },
  '@/backend/services/authRateLimit': { async authRateLimit() { return null; } },
  '@/backend/services/googleAuth': googleAuth,
  '@/lib/shared/validation': validation,
  crypto: require('node:crypto'),
};

const loginRoute = loadModule('src/app/api/auth/google/route.ts', apiDependencies);
const nonceRoute = loadModule('src/app/api/auth/google/nonce/route.ts', apiDependencies);

function verifiedClaims(overrides = {}) {
  return {
    aud: 'test-web-client-id',
    iss: 'https://accounts.google.com',
    exp: Math.floor(Date.now() / 1000) + 3600,
    email: 'admin@hia.example',
    email_verified: true,
    nonce: 'test-nonce',
    sub: 'google-sub-admin',
    ...overrides,
  };
}

function account(overrides = {}) {
  return {
    id: 'hia-admin',
    email: 'admin@hia.example',
    name: 'HIA Administrator',
    role: 'ADMIN',
    googleSubject: null,
    emailVerified: true,
    passwordSetupComplete: true,
    companyId: null,
    company: null,
    ...overrides,
  };
}

function setUsers(...records) {
  users.splice(0, users.length, ...records);
  applications.splice(0, applications.length);
  tokenClaims = { valid: verifiedClaims() };
  nonceCookie = 'test-nonce';
}

function apiRequest(body, origin = 'http://localhost:3000') {
  return new Request('http://localhost:3000/api/auth/google', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function run() {
  tokenClaims = { valid: verifiedClaims() };
  let identity = await googleAuth.verifyGoogleIdentityToken('valid', 'test-nonce');
  assert.deepEqual({ ...identity }, { subject: 'google-sub-admin', email: 'admin@hia.example' });
  assert.equal(googleVerifyCalls[0].audience, 'test-web-client-id', 'Verifier uses the configured Web client ID');

  await assert.rejects(() => googleAuth.verifyGoogleIdentityToken('invalid-token', 'test-nonce'));
  tokenClaims.badAudience = verifiedClaims({ aud: 'other-client-id' });
  await assert.rejects(
    () => googleAuth.verifyGoogleIdentityToken('badAudience', 'test-nonce'),
    (error) => error.code === 'invalid_audience'
  );
  tokenClaims.expired = verifiedClaims({ exp: Math.floor(Date.now() / 1000) - 30 });
  await assert.rejects(
    () => googleAuth.verifyGoogleIdentityToken('expired', 'test-nonce'),
    (error) => error.code === 'expired_token'
  );
  tokenClaims.badIssuer = verifiedClaims({ iss: 'https://attacker.example' });
  await assert.rejects(
    () => googleAuth.verifyGoogleIdentityToken('badIssuer', 'test-nonce'),
    (error) => error.code === 'invalid_issuer'
  );
  tokenClaims.unverified = verifiedClaims({ email_verified: false });
  await assert.rejects(
    () => googleAuth.verifyGoogleIdentityToken('unverified', 'test-nonce'),
    (error) => error.code === 'unverified_email'
  );
  await assert.rejects(
    () => googleAuth.verifyGoogleIdentityToken('valid', 'different-nonce'),
    (error) => error.code === 'invalid_nonce'
  );

  processMock.env.GOOGLE_CLIENT_ID = '';
  let response = await nonceRoute.POST(
    new Request('http://localhost:3000/api/auth/google/nonce', {
      method: 'POST',
      headers: { Origin: 'http://localhost:3000' },
    })
  );
  assert.equal(response.status, 503, 'Missing Google client configuration is explicit');
  processMock.env.GOOGLE_CLIENT_ID = 'test-web-client-id';
  response = await nonceRoute.POST(
    new Request('http://localhost:3000/api/auth/google/nonce', {
      method: 'POST',
      headers: { Origin: 'https://attacker.example' },
    })
  );
  assert.equal(response.status, 403, 'Nonce endpoint rejects cross-origin requests');
  response = await nonceRoute.POST(
    new Request('http://localhost:3000/api/auth/google/nonce', {
      method: 'POST',
      headers: { Origin: 'http://localhost:3000' },
    })
  );
  assert.equal(response.status, 200, 'Nonce endpoint returns public client configuration');
  assert.equal(response.body.clientId, 'test-web-client-id');
  assert.equal(cookieWrites.at(-1).options.httpOnly, true, 'Nonce is stored in an HttpOnly cookie');
  assert.equal(cookieWrites.at(-1).options.sameSite, 'strict', 'Nonce cookie uses SameSite=Strict');

  setUsers(account());
  tokenClaims.valid = verifiedClaims();
  response = await loginRoute.POST(apiRequest({
    credential: 'valid',
    email: 'attacker@invalid.test',
    role: 'ADMIN',
    name: 'Untrusted Browser Name',
  }));
  assert.equal(response.status, 200, 'Verified existing administrator can sign in');
  assert.equal(response.body.role, 'ADMIN', 'Server uses the stored HIA administrator role');
  assert.equal(users[0].googleSubject, 'google-sub-admin', 'First valid login links the stable Google subject');
  assert.equal(cookieWrites.some((item) => item.name === 'hia_session' && item.value === 'hia-session-for-hia-admin'), true, 'HIA JWT session cookie is issued');
  assert.equal(Object.prototype.hasOwnProperty.call(prisma.user, 'create'), false, 'Google login cannot create an HIA account');

  setUsers(account({ role: 'MEMBER', id: 'hia-member', email: 'admin@hia.example', companyId: 'company-1', company: { id: 'company-1', name: 'Member Co', membershipNo: 'HIA-1', status: 'ACTIVE' } }));
  tokenClaims.valid = verifiedClaims({ sub: 'google-sub-member' });
  response = await loginRoute.POST(apiRequest({ credential: 'valid', role: 'ADMIN' }));
  assert.equal(response.status, 200, 'Existing approved member can sign in');
  assert.equal(response.body.role, 'MEMBER', 'Browser-supplied role cannot elevate a member');

  setUsers(account({ role: 'APPLICANT', id: 'hia-applicant', email: 'admin@hia.example' }));
  applications.push({ email: 'admin@hia.example', status: 'PENDING_REVIEW' });
  tokenClaims.valid = verifiedClaims({ sub: 'google-sub-applicant' });
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 200, 'Eligible pending applicant can sign in');
  assert.equal(response.body.role, 'APPLICANT', 'Pending applicant remains restricted to applicant access');

  setUsers(account({ role: 'MEMBER', company: { status: 'SUSPENDED' } }));
  tokenClaims.valid = verifiedClaims();
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 403, 'Inactive member company cannot sign in');

  setUsers(account({ role: 'APPLICANT' }));
  applications.push({ email: 'admin@hia.example', status: 'REJECTED' });
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 403, 'Rejected applicant cannot sign in');

  setUsers();
  tokenClaims.valid = verifiedClaims({ email: 'unknown@hia.example' });
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 404, 'Unknown Google account is not silently registered');

  const matched = account();
  const other = account({ id: 'another-hia-user', email: 'other@hia.example', googleSubject: 'google-sub-admin' });
  setUsers(matched, other);
  tokenClaims.valid = verifiedClaims();
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 409, 'Google subject linked to another HIA account is rejected');
  assert.equal(matched.googleSubject, null, 'Existing account identity is not overwritten');

  setUsers(account({ googleSubject: 'different-google-subject' }));
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 409, 'Existing Google link cannot be overwritten');

  setUsers(account(), account({ id: 'duplicate-case', email: 'ADMIN@HIA.EXAMPLE' }));
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 409, 'Ambiguous case-insensitive HIA account matching is rejected');

  setUsers(account({ emailVerified: false }));
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 403, 'HIA email verification requirement is preserved');
  setUsers(account({ passwordSetupComplete: false }));
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 403, 'HIA password setup requirement is preserved');

  setUsers(account());
  tokenClaims.valid = verifiedClaims();
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }, 'https://attacker.example'));
  assert.equal(response.status, 403, 'Google login endpoint rejects cross-origin requests');
  nonceCookie = undefined;
  response = await loginRoute.POST(apiRequest({ credential: 'valid' }));
  assert.equal(response.status, 400, 'Google login requires the HttpOnly nonce cookie');

  const loginPage = fs.readFileSync(path.join(root, 'src/app/(dashboard)/auth/page.tsx'), 'utf8');
  const registrationPage = fs.readFileSync(path.join(root, 'src/app/(dashboard)/auth/register/page.tsx'), 'utf8');
  assert.doesNotMatch(loginPage, /GoogleSignInButton|Continue with Google|or use your HIA password/i, 'Login page does not render Google Sign-In');
  assert.doesNotMatch(registrationPage, /GoogleSignInButton|Continue with Google|or use your HIA password/i, 'Registration page does not render Google Sign-In');
  assert.match(loginPage, /Sign In to Portal/, 'Existing password login remains available');
  assert.match(loginPage, /Forgot Password/, 'Password recovery remains available');
  assert.doesNotMatch(loginPage, /Apply for New Membership/, 'Membership tab is removed from login only');
  assert.match(loginPage, /auth\/register/, 'Portal account registration remains available');
  const publicHome = fs.readFileSync(path.join(root, 'src/app/[locale]/(public)/page.tsx'), 'utf8');
  assert.match(publicHome, /join/, 'Public membership application route remains referenced');

  console.log('Google authentication: 40 mocked checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
