// Mocked test (no real database): a member company can edit only its own company profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
let currentUser = null;
const updates = [];

const companies = {
  'company-a': { id: 'company-a', name: 'Company A', logo: 'https://old.example/logo.png', gallery: '[]', isPublic: true, status: 'ACTIVE' },
  'company-b': { id: 'company-b', name: 'Company B', isPublic: true, status: 'ACTIVE' },
};

const prisma = {
  auditLog: {
    async create() {
      return { id: 'audit-test' };
    },
  },
  company: {
    async findUnique({ where }) {
      return companies[where.id] ? { ...companies[where.id], users: [] } : null;
    },
    async update({ where, data }) {
      updates.push({ id: where.id, data });
      Object.assign(companies[where.id], data);
      return companies[where.id];
    },
  },
};

function compile(relativePath) {
  return ts.transpile(fs.readFileSync(path.join(root, relativePath), 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
}

function loadModule(relativePath, dependencies) {
  const mod = { exports: {} };
  vm.runInNewContext(compile(relativePath), {
    exports: mod.exports,
    module: mod,
    require(specifier) {
      if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
      return dependencies[specifier];
    },
    console, Promise, Object, Array, Date, Number, String, URL, JSON, RegExp, Boolean, Error,
  });
  return mod.exports;
}

const validation = loadModule('lib/shared/validation.ts', {});
const route = loadModule('src/app/api/members/[id]/route.ts', {
  'next/server': {
    NextResponse: { json: (body, init = {}) => ({ body, status: init.status || 200 }) },
  },
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/auth': { getCurrentUser: async () => currentUser },
  '@prisma/client': { Prisma: {} },
  '@/lib/shared/validation': validation,
});

const patch = (id, body) =>
  route.PATCH(
    new Request(`http://localhost/api/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  );

async function run() {
  currentUser = null;
  let res = await patch('company-b', { description: 'x' });
  assert.equal(res.status, 401, 'Anonymous users cannot edit companies');

  currentUser = { id: 'u-a', role: 'MEMBER', companyId: 'company-a' };
  res = await patch('company-b', { description: 'Overwritten by A' });
  assert.equal(res.status, 403, 'Member of company A cannot edit company B');
  assert.equal(companies['company-b'].description, undefined, 'Company B is unchanged');

  res = await patch('company-a', { description: 'Updated by owner' });
  assert.equal(res.status, 200, 'Member can edit their own company');
  assert.equal(companies['company-a'].description, 'Updated by owner');

  const freshLogo = 'https://blob.example/company/logo-new.webp';
  const gallery = [{ url: 'https://blob.example/company/factory.webp', caption: 'Factory' }];
  res = await patch('company-a', { logo: freshLogo, gallery });
  assert.equal(res.status, 200, 'Member can save replacement logo and gallery images');
  assert.equal(companies['company-a'].logo, freshLogo, 'Replacement logo persists on the company record');
  assert.deepEqual(JSON.parse(companies['company-a'].gallery), gallery, 'Gallery URLs persist on the company record');
  assert.equal(res.body.company.logo, freshLogo, 'Save response returns the authoritative logo URL');
  assert.equal(JSON.stringify(res.body.company.gallery), JSON.stringify(gallery), 'Save response returns the authoritative gallery URLs');
  res = await patch('company-a', { logo: '', gallery: [] });
  assert.equal(res.status, 200, 'Member can remove the company logo and gallery images');
  assert.equal(companies['company-a'].logo, null, 'Logo removal persists as null');
  assert.deepEqual(JSON.parse(companies['company-a'].gallery), [], 'Gallery removal persists as an empty list');

  res = await patch('company-a', { status: 'ACTIVE' });
  assert.equal(res.status, 403, 'Members cannot change their own membership status');
  res = await patch('company-a', { membershipNo: 'HIA999' });
  assert.equal(res.status, 403, 'Members cannot change their own membership number');

  currentUser = { id: 'u-x', role: 'MEMBER', companyId: null };
  res = await patch('company-a', { description: 'No company' });
  assert.equal(res.status, 403, 'A member without a company cannot edit any company');

  currentUser = { id: 'u-app', role: 'APPLICANT', companyId: 'company-a' };
  res = await patch('company-a', { description: 'Applicant edit' });
  assert.equal(res.status, 403, 'Non-member roles cannot edit company profiles');

  currentUser = { id: 'admin', role: 'ADMIN', companyId: null };
  res = await patch('company-b', { description: 'Admin edit' });
  assert.equal(res.status, 200, 'Administrators can edit any company');

  assert.deepEqual(updates.map((u) => u.id), ['company-a', 'company-a', 'company-a', 'company-b']);
  console.log('company-ownership-test: all assertions passed (mocked database)');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
