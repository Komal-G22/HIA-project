// Mocked media API checks. These tests never contact Blob storage or a database.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
let currentUser = null;
let failStorage = false;
const runtimeEnv = { BLOB_READ_WRITE_TOKEN: 'mock-token', NODE_ENV: 'test' };
const assets = [];
const prisma = {
  mediaAsset: {
    async findFirst() { return null; },
    async create({ data }) { const asset = { id: `asset-${assets.length + 1}`, ...data }; assets.push(asset); return asset; },
  },
};

const source = fs.readFileSync(path.join(root, 'src/app/api/media/route.ts'), 'utf8');
const compiled = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true });
const routeModule = { exports: {} };
vm.runInNewContext(compiled, {
  exports: routeModule.exports,
  module: routeModule,
  require(specifier) {
    const dependencies = {
      'next/server': { NextResponse: { json: (body, init = {}) => ({ body, status: init.status || 200 }) } },
      '@vercel/blob': { put: async (pathname) => { if (failStorage) throw new Error('storage unavailable'); return { url: `https://blob.example/${pathname}`, pathname }; } },
      crypto,
      'fs/promises': { mkdir: async () => undefined, writeFile: async () => undefined },
      path,
      '@/backend/db': { __esModule: true, default: prisma },
      '@/backend/auth': { getCurrentUser: async () => currentUser },
    };
    if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
    return dependencies[specifier];
  },
  console, Promise, Object, Array, Date, Number, String, URL, Uint8Array, Map, Set, Error, File, FormData,
  process: { env: runtimeEnv, cwd: () => root },
});

function request(file, type, key = 'resources') {
  const form = new FormData();
  form.append('file', file);
  form.append('key', key);
  form.append('altText', file.name);
  return new Request('http://local/api/media', { method: 'POST', body: form });
}

async function run() {
  const post = routeModule.exports.POST;
  const pdf = new File(['%PDF-1.7\nHIA resource'], 'resource.pdf', { type: 'application/pdf' });
  currentUser = null;
  let response = await post(request(pdf));
  assert.equal(response.status, 403, 'anonymous users cannot upload admin CMS files');
  currentUser = { role: 'MEMBER', id: 'member-a', email: 'member@example.test' };
  response = await post(request(pdf));
  assert.equal(response.status, 403, 'members cannot upload website-wide CMS files');
  currentUser = { role: 'ADMIN', id: 'admin-a', email: 'admin@example.test' };
  response = await post(request(pdf));
  assert.equal(response.status, 200, 'admin can upload a supported resource document');
  assert.equal(response.body.asset.mimeType, 'application/pdf', 'uploaded document MIME type is preserved');
  assert.equal(assets.length, 1, 'upload metadata is persisted once');

  const eventPhoto = new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])], 'event-photo.jpg', { type: 'image/jpeg' });
  response = await post(request(eventPhoto, undefined, 'events'));
  assert.equal(response.status, 200, 'admin can upload the main event photograph');
  assert.equal(response.body.asset.key, 'events', 'event photograph uses the existing events media category');
  assert.match(response.body.asset.url, /^https:\/\/blob\.example\//, 'configured Blob storage returns a public absolute URL');

  runtimeEnv.BLOB_READ_WRITE_TOKEN = '';
  runtimeEnv.NODE_ENV = 'development';
  response = await post(request(eventPhoto, undefined, 'events'));
  assert.equal(response.status, 200, 'development upload remains available without a Blob token');
  assert.match(response.body.asset.url, /^\/uploads\/cms\/events\//, 'development upload returns its relative public path');
  runtimeEnv.BLOB_READ_WRITE_TOKEN = 'mock-token';
  runtimeEnv.NODE_ENV = 'test';

  const invalidPdf = new File(['not a PDF'], 'invalid.pdf', { type: 'application/pdf' });
  response = await post(request(invalidPdf));
  assert.equal(response.status, 400, 'invalid document signatures are rejected');
  assert.equal(assets.length, 3, 'invalid file is not persisted');

  failStorage = true;
  response = await post(request(new File(['%PDF-1.7\nRetry'], 'retry.pdf', { type: 'application/pdf' })));
  assert.equal(response.status, 500, 'Blob storage failure returns a handled error');
  assert.equal(assets.length, 3, 'failed storage is not recorded as an asset');
  console.log('admin-media-upload-test: event image uploads and Blob/local URL behavior passed (mocked storage/database)');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
