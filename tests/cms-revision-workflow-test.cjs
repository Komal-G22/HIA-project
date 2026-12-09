const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const content = new Map();
const revisions = new Map();
const auditEntries = [];
const queuedAfter = [];
let currentUser = null;
let nextRevisionId = 1;
const pretranslated = [];

const prisma = {
  siteContent: {
    async findUnique({ where }) {
      return content.get(where.key) || null;
    },
    async findMany({ where }) {
      return [...content.values()].filter(
        (item) => !where || where.isPublished === undefined || item.isPublished === where.isPublished
      );
    },
    async upsert({ where, create, update }) {
      const existing = content.get(where.key);
      const record = {
        id: existing?.id || `content-${where.key}`,
        ...existing,
        ...(existing ? update : create),
        updatedAt: new Date(),
      };
      content.set(where.key, record);
      return record;
    },
    async update({ where, data }) {
      const existing = content.get(where.key);
      if (!existing) throw new Error('Content not found');
      const record = { ...existing, ...data, updatedAt: new Date() };
      content.set(where.key, record);
      return record;
    },
  },
  siteContentRevision: {
    async create({ data }) {
      const revision = {
        id: `revision-${nextRevisionId++}`,
        ...data,
        createdAt: new Date(),
      };
      revisions.set(revision.id, revision);
      return revision;
    },
    async findFirst({ where }) {
      const revision = revisions.get(where.id);
      return revision && revision.key === where.key ? revision : null;
    },
    async findMany({ where }) {
      return [...revisions.values()]
        .filter((revision) => revision.key === where.key)
        .sort((left, right) => right.createdAt - left.createdAt);
    },
  },
  auditLog: {
    async create({ data }) {
      const entry = { id: `audit-${auditEntries.length + 1}`, ...data };
      auditEntries.push(entry);
      return entry;
    },
  },
  async $transaction(callback) {
    return callback(prisma);
  },
};

const dependencies = {
  'next/server': {
    NextResponse: {
      json(body, init = {}) {
        return { body, status: init.status || 200 };
      },
    },
    after(callback) {
      queuedAfter.push(callback);
    },
  },
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/auth': { getCurrentUser: async () => currentUser },
  '@/backend/services/translationService': {
    async pretranslateContent(params) {
      pretranslated.push(params);
    },
  },
  '@/lib/shared/validation': {
    isRecord(value) {
      return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    },
    normalizeEmail(value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value.trim().toLowerCase() : null;
    },
    normalizeIndianContactPhone(value) {
      return /^\+?[\d\s()-]{10,16}$/.test(value) ? value.trim() : null;
    },
  },
};

const sourcePath = path.join(root, 'src/app/api/content/route.ts');
const compiled = ts.transpile(fs.readFileSync(sourcePath, 'utf8'), {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
  esModuleInterop: true,
});
const routeModule = { exports: {} };
vm.runInNewContext(compiled, {
  exports: routeModule.exports,
  module: routeModule,
  require(specifier) {
    if (!(specifier in dependencies)) {
      throw new Error(`Unexpected CMS API dependency: ${specifier}`);
    }
    return dependencies[specifier];
  },
  console,
  Promise,
  Map,
  Object,
  Array,
  JSON,
  URL,
});

const route = routeModule.exports;

function request(url, body) {
  return new Request(`http://localhost${url}`, {
    method: body === undefined ? 'GET' : 'PUT',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function run() {
  let response = await route.GET(request('/api/content?all=true'));
  assert.equal(response.status, 403, 'Public users cannot list drafts or unpublished content');

  response = await route.PUT(
    request('/api/content', {
      action: 'draft',
      key: 'home_hero',
      value: { heading: 'Draft headline' },
    })
  );
  assert.equal(response.status, 403, 'Public users cannot create CMS drafts');

  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  response = await route.PUT(
    request('/api/content', {
      action: 'draft',
      key: 'contact_details',
      value: { directionsUrl: 'javascript:alert(1)' },
    })
  );
  assert.equal(response.status, 400, 'CMS rejects executable URL protocols');
  response = await route.PUT(
    request('/api/content', {
      action: 'draft',
      key: 'contact_details',
      value: { email: 'not-an-email' },
    })
  );
  assert.equal(response.status, 400, 'CMS validates actual contact email fields');
  response = await route.PUT(
    request('/api/content', {
      action: 'draft',
      key: 'contact_details',
      value: {
        emailLabel: 'Official Inquiries Email:',
        email: 'admin@example.test',
      },
    })
  );
  assert.equal(response.status, 200, 'CMS does not misvalidate editable email labels');

  content.set('home_hero', {
    id: 'content-home_hero',
    key: 'home_hero',
    value: JSON.stringify({ heading: 'Live headline' }),
    title: 'Homepage Hero',
    section: 'HOME',
    isPublished: true,
    updatedBy: currentUser.email,
    updatedAt: new Date(),
  });

  response = await route.PUT(
    request('/api/content', {
      action: 'draft',
      key: 'home_hero',
      value: { heading: 'Draft headline' },
    })
  );
  assert.equal(response.status, 200);
  const draftId = response.body.revision.id;
  assert.equal(response.body.published, false);
  assert.equal(
    JSON.parse(content.get('home_hero').value).heading,
    'Live headline',
    'Saving a draft leaves the live site content unchanged'
  );

  response = await route.GET(request('/api/content?key=home_hero&previewId=' + draftId));
  assert.equal(response.status, 200);
  assert.equal(response.body.preview.value.heading, 'Draft headline');
  response = await route.GET(request('/api/content?key=home_hero'));
  assert.equal(response.body.content.heading, 'Live headline');

  response = await route.GET(request('/api/content?key=home_hero&history=true'));
  assert.equal(response.status, 200);
  assert.ok(response.body.revisions.some((revision) => revision.action === 'DRAFT'));

  response = await route.PUT(
    request('/api/content', {
      action: 'publish',
      key: 'home_hero',
      value: { heading: 'Published headline' },
    })
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.published, true);
  assert.equal(JSON.parse(content.get('home_hero').value).heading, 'Published headline');
  assert.ok(response.body.revision.action === 'PUBLISH');
  const previous = [...revisions.values()].find((revision) => revision.action === 'PREVIOUS');
  assert.ok(previous, 'Publishing saves the previous live version');

  while (queuedAfter.length) await queuedAfter.shift()();
  assert.equal(pretranslated.length, 1, 'Publishing schedules Kannada pretranslation');

  response = await route.PUT(
    request('/api/content', { action: 'unpublish', key: 'home_hero' })
  );
  assert.equal(response.status, 200);
  assert.equal(content.get('home_hero').isPublished, false);
  response = await route.GET(request('/api/content?key=home_hero'));
  assert.equal(response.body.content, null, 'Unpublished content is hidden from public reads');
  assert.equal(JSON.parse(content.get('home_hero').value).heading, 'Published headline');

  response = await route.PUT(
    request('/api/content', {
      action: 'restore',
      key: 'home_hero',
      revisionId: previous.id,
    })
  );
  assert.equal(response.status, 200);
  assert.equal(JSON.parse(content.get('home_hero').value).heading, 'Live headline');
  assert.equal(response.body.revision.action, 'RESTORE');
  assert.ok(auditEntries.length >= 4, 'CMS actions are recorded in the audit log');

  currentUser = { role: 'MEMBER', email: 'member@example.test' };
  response = await route.GET(request('/api/content?key=home_hero&history=true'));
  assert.equal(response.status, 403, 'Members cannot view revision history');

  console.log('CMS revision workflow: 28 checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
