const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const source = (relativePath) =>
  fs.readFileSync(path.join(root, relativePath), 'utf8');

function compile(relativePath, imports, globals = {}) {
  const output = ts.transpile(source(relativePath), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
  const module = { exports: {} };
  const localRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
      return imports[specifier];
    }
    throw new Error(`Unexpected dependency in ${relativePath}: ${specifier}`);
  };
  new Function('require', 'module', 'exports', ...Object.keys(globals), output)(
    localRequire,
    module,
    module.exports,
    ...Object.values(globals)
  );
  return module.exports;
}

const originalEnv = {
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  PRIVATE_BLOB_READ_WRITE_TOKEN: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
};
const mediaPutCalls = [];
const prisma = {
  mediaAsset: {
    async findFirst() {
      return null;
    },
    async create({ data }) {
      return { id: 'media-test', ...data };
    },
  },
};
let currentUser = null;
const responseApi = {
  json(body, init = {}) {
    return new Response(JSON.stringify(body), {
      status: init.status || 200,
      headers: { 'content-type': 'application/json', ...(init.headers || {}) },
    });
  },
};

const mediaRoute = compile(
  'src/app/api/media/route.ts',
  {
    'next/server': { NextResponse: responseApi },
    'fs/promises': { async mkdir() {}, async writeFile() {} },
    crypto,
    path,
    '@vercel/blob': {
      async put(pathname, _file, options) {
        mediaPutCalls.push({ pathname, options });
        return {
          url: 'https://public.blob.vercel-storage.com/test-image',
          pathname,
        };
      },
      async del() {},
    },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': {
      async getCurrentUser() {
        return currentUser;
      },
    },
  },
  { process, URL, File }
);

let handleUploadOptions = null;
const privateRoute = compile(
  'src/app/api/applications/documents/upload/route.ts',
  {
    '@vercel/blob/client': {
      async handleUpload(options) {
        handleUploadOptions = options;
        if (options.token === 'invalid-test-token') {
          throw new Error(`Blob rejected token ${options.token}`);
        }
        const payload = options.body.payload;
        await options.onBeforeGenerateToken(
          payload.pathname,
          payload.clientPayload,
          payload.multipart
        );
        return {
          type: 'blob.generate-client-token',
          clientToken: 'test-only-client-token',
        };
      },
    },
    'next/server': { NextResponse: responseApi },
    '@/backend/services/rateLimiter': {
      getTrustedClientIp: () => '127.0.0.1',
      async checkDistributedRateLimit() {
        return { allowed: true };
      },
    },
    '@/backend/services/privateBlobStorage': {
      getPrivateBlobToken() {
        return process.env.PRIVATE_BLOB_READ_WRITE_TOKEN?.trim() || null;
      },
    },
    '@/lib/shared/validation': {
      isRecord(value) {
        return Boolean(value && typeof value === 'object' && !Array.isArray(value));
      },
      normalizeEmail(value) {
        return typeof value === 'string' && value.includes('@')
          ? value.trim().toLowerCase()
          : null;
      },
    },
  },
  { process, URL, Response }
);

const privateStorage = compile(
  'backend/services/privateBlobStorage.ts',
  { 'server-only': {} },
  { process, URL }
);

function assertStatus(response, expected) {
  assert.equal(response.status, expected);
}

async function postPrivateUpload(origin = 'https://hia.local') {
  const body = {
    type: 'blob.generate-client-token',
    payload: {
      pathname:
        'hia-membership-documents/00000000-0000-0000-0000-000000000000/COMPANY_PROFILE-profile.pdf',
      multipart: false,
      clientPayload: JSON.stringify({
        email: 'Applicant@example.invalid',
        docType: 'COMPANY_PROFILE',
      }),
    },
  };
  return privateRoute.POST(
    new Request('https://hia.local/api/applications/documents/upload', {
      method: 'POST',
      headers: {
        origin,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  );
}

async function run() {
  const blobPackage = JSON.parse(
    fs.readFileSync(path.join(root, 'node_modules/@vercel/blob/package.json'), 'utf8')
  );
  assert.equal(blobPackage.version, '2.9.0', 'Installed SDK version is pinned by lockfile');
  assert.match(source('src/app/api/applications/documents/upload/route.ts'), /handleUpload\(/);
  assert.match(source('src/app/[locale]/(public)/join/page.tsx'), /access:\s*'private'/);

  process.env.BLOB_READ_WRITE_TOKEN = '   ';
  currentUser = { id: 'admin-test', email: 'admin@example.invalid', role: 'ADMIN' };
  const missingPublicConfig = await mediaRoute.POST(
    new Request('https://hia.local/api/media', { method: 'POST', body: new FormData() })
  );
  assertStatus(missingPublicConfig, 503);
  assert.equal(mediaPutCalls.length, 0, 'Missing public token prevents Blob writes');

  process.env.BLOB_READ_WRITE_TOKEN = 'public-test-token';
  currentUser = null;
  const unauthorizedMedia = await mediaRoute.POST(
    new Request('https://hia.local/api/media', { method: 'POST', body: new FormData() })
  );
  assertStatus(unauthorizedMedia, 403);
  assert.equal(mediaPutCalls.length, 0, 'Unauthenticated CMS uploads do not write public blobs');

  currentUser = { id: 'admin-test', email: 'admin@example.invalid', role: 'ADMIN' };
  const imageForm = new FormData();
  imageForm.set('file', new File([Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'banner.png', { type: 'image/png' }));
  imageForm.set('key', 'home-banner');
  const publicUpload = await mediaRoute.POST(
    new Request('https://hia.local/api/media', { method: 'POST', body: imageForm })
  );
  assertStatus(publicUpload, 200);
  assert.equal(mediaPutCalls.length, 1);
  assert.equal(mediaPutCalls[0].options.access, 'public');
  assert.equal(mediaPutCalls[0].options.token, 'public-test-token');

  delete process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
  const missingPrivateConfig = await postPrivateUpload();
  assertStatus(missingPrivateConfig, 503);
  assert.equal(handleUploadOptions, null, 'Missing private token prevents client-token generation');

  process.env.PRIVATE_BLOB_READ_WRITE_TOKEN = '   ';
  assert.equal(privateStorage.getPrivateBlobToken(), null, 'Whitespace-only private token is invalid');
  assertStatus(await postPrivateUpload(), 503);

  process.env.PRIVATE_BLOB_READ_WRITE_TOKEN = 'private-test-token';
  process.env.NEXT_PUBLIC_SITE_URL = 'not-a-valid-url';
  assertStatus(await postPrivateUpload(), 503);

  process.env.NEXT_PUBLIC_SITE_URL = 'https://hia.local';
  assertStatus(await postPrivateUpload('https://untrusted.invalid'), 403);
  assert.equal(handleUploadOptions, null, 'Invalid upload origin cannot generate a token');

  const privateUpload = await postPrivateUpload();
  assertStatus(privateUpload, 200);
  assert.equal(handleUploadOptions.token, 'private-test-token');
  assert.notEqual(handleUploadOptions.token, process.env.BLOB_READ_WRITE_TOKEN);
  assert.equal(handleUploadOptions.request.headers.get('origin'), 'https://hia.local');
  assert.equal(
    privateStorage.isMembershipDocumentBlobUrl(
      'https://store.private.blob.vercel-storage.com/hia-membership-documents/test.pdf'
    ),
    true
  );
  assert.equal(
    privateStorage.isMembershipDocumentBlobUrl(
      'https://store.public.blob.vercel-storage.com/hia-membership-documents/test.pdf'
    ),
    false
  );
  assert.match(source('src/app/api/applications/route.ts'), /isMembershipDocumentBlobUrl/);
  assert.match(source('src/app/api/applications/route.ts'), /getPrivateBlobToken/);
  assert.match(
    source('src/app/[locale]/(public)/join/page.tsx'),
    /getText\('privateUploadUnavailable'\)/
  );
  assert.ok(
    JSON.parse(source('messages/en.json')).validation.privateUploadUnavailable,
    'Private upload configuration errors have a localized English message'
  );
  assert.ok(
    JSON.parse(source('messages/kn.json')).validation.privateUploadUnavailable,
    'Private upload configuration errors have a localized Kannada message'
  );

  process.env.PRIVATE_BLOB_READ_WRITE_TOKEN = 'invalid-test-token';
  const invalidPrivateConfig = await postPrivateUpload();
  assertStatus(invalidPrivateConfig, 400);
  const invalidConfigBody = await invalidPrivateConfig.json();
  assert.doesNotMatch(JSON.stringify(invalidConfigBody), /invalid-test-token/);

  console.log('Blob upload tests passed; no external Blob or database calls.');
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
