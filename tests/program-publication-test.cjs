// Route-level publication regression tests with an in-memory Program model.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
let currentUser = null;
let nextId = 2;
const rows = [{ id: 'existing-program', title: 'Legacy program', category: 'Training', description: 'Existing content', schedule: 'June', location: 'HIA', fee: 'Free', targetAudience: 'Members', status: 'COMPLETED', isPublished: true, pastRecords: null, image: null }];
const prisma = {
  program: {
    async findMany({ where }) { return rows.filter((row) => where.isPublished === undefined || row.isPublished).filter((row) => !where.category || row.category === where.category); },
    async create({ data }) { const row = { id: `program-${nextId++}`, ...data }; rows.push(row); return row; },
    async update({ where, data }) { const row = rows.find((item) => item.id === where.id); if (!row) { const error = new Error('missing'); error.code = 'P2025'; throw error; } Object.assign(row, data); return row; },
  },
};
const response = { json: (body, init = {}) => ({ body, status: init.status || 200, headers: init.headers || {} }) };
const compiled = ts.transpile(fs.readFileSync(path.join(root, 'src/app/api/programs/route.ts'), 'utf8'), {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true,
});
const moduleRef = { exports: {} };
vm.runInNewContext(compiled, {
  exports: moduleRef.exports, module: moduleRef,
  require(specifier) {
    if (specifier === 'next/server') return { NextResponse: response, after: (callback) => callback() };
    if (specifier === '@/backend/db') return { __esModule: true, default: prisma };
    if (specifier === '@/backend/auth') return { getCurrentUser: async () => currentUser };
    if (specifier === '@/backend/services/translationService') return { pretranslateContent: async () => undefined };
    throw new Error(`Unexpected dependency: ${specifier}`);
  },
  console, Promise, Object, Array, Date, Number, String, URL, JSON, RegExp, Boolean, Error,
});
const route = moduleRef.exports;

async function run() {
  let result = await route.GET(new Request('http://local/api/programs'));
  assert.equal(result.body.programs.length, 1, 'public GET includes migrated legacy programs');
  assert.equal(result.body.programs[0].status, 'COMPLETED', 'lifecycle status is preserved independently');
  assert.equal(result.headers['Cache-Control'], 'no-store, max-age=0');

  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  result = await route.POST(new Request('http://local/api/programs', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'New draft', category: 'Training', description: 'Not yet public', status: 'ONGOING' }),
  }));
  assert.equal(result.status, 200);
  assert.equal(result.body.program.isPublished, false, 'new programs default to unpublished');
  assert.equal(result.body.program.status, 'ONGOING', 'publication does not alter lifecycle state');
  assert.equal((await route.GET(new Request('http://local/api/programs'))).body.programs.length, 1, 'new draft is hidden from public API');

  const adminList = await route.GET(new Request('http://local/api/programs?admin=true'));
  assert.equal(adminList.body.programs.length, 2, 'authorized admins can preview drafts');
  const programId = result.body.program.id;
  result = await route.PATCH(new Request(`http://local/api/programs/${programId}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: programId, isPublished: true }),
  }), { params: Promise.resolve({ id: programId }) });
  assert.equal(result.body.program.isPublished, true, 'admin can publish without changing lifecycle status');
  assert.equal(result.body.program.status, 'ONGOING');
  assert.equal((await route.GET(new Request('http://local/api/programs'))).body.programs.length, 2, 'published program appears publicly');

  currentUser = null;
  result = await route.PATCH(new Request('http://local/api/programs/program-2', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPublished: false }),
  }), { params: Promise.resolve({ id: 'program-2' }) });
  assert.equal(result.status, 403, 'non-admin cannot change publication status');

  const migration = fs.readFileSync(path.join(root, 'prisma/migrations/20261211090000_add_program_publication/migration.sql'), 'utf8');
  assert.match(migration, /ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT true/i, 'migration preserves existing program visibility');
  assert.match(migration, /SET DEFAULT false/i, 'future database inserts default to drafts');
  console.log('program-publication-test: all assertions passed (mocked database; migration not applied)');
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
