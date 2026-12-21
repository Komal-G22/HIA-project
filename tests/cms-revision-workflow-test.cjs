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
const revalidatedPaths = [];
const visualEditSource = fs.readFileSync(path.join(root, 'lib/cms/visualEdit.ts'), 'utf8');
const visualEditOutput = ts.transpile(visualEditSource, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
});
const visualEditModule = { exports: {} };
new Function('module', 'exports', visualEditOutput)(visualEditModule, visualEditModule.exports);
const officeBearerContentSource = fs.readFileSync(path.join(root, 'lib/cms/officeBearerContent.ts'), 'utf8');
const officeBearerContentOutput = ts.transpile(officeBearerContentSource, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
});
const officeBearerContentModule = { exports: {} };
new Function('module', 'exports', officeBearerContentOutput)(
  officeBearerContentModule,
  officeBearerContentModule.exports
);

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
  'next/cache': {
    revalidatePath(...args) {
      revalidatedPaths.push(args);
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
  '@/lib/cms/visualEdit': visualEditModule.exports,
  '@/lib/cms/officeBearerContent': officeBearerContentModule.exports,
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
  response = await route.PUT(
    request('/api/content', {
      action: 'field',
      key: 'contact_details',
      fieldPath: ['email'],
      value: 'public@example.test',
    })
  );
  assert.equal(response.status, 403, 'Public users cannot use visual CMS updates');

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
  assert.ok(
    revalidatedPaths.some(([path, type]) => path === '/[locale]' && type === 'layout'),
    'Publishing refreshes the shared public locale layout'
  );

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

  content.set('contact_details', {
    id: 'content-contact_details',
    key: 'contact_details',
    value: JSON.stringify({
      en: { phone: '+91 9876543210', email: 'old-en@example.test' },
      kn: { phone: '+91 9876543211', email: 'old-kn@example.test' },
    }),
    title: 'Contact Page',
    section: 'CONTACT',
    isPublished: true,
    updatedBy: currentUser.email,
    updatedAt: new Date(),
  });

  response = await route.PUT(
    request('/api/content', {
      action: 'field',
      key: 'contact_details',
      fieldPath: ['en', 'phone'],
      value: '',
    })
  );
  assert.equal(response.status, 200, 'Admin can explicitly remove a phone number');
  response = await route.PUT(
    request('/api/content', {
      action: 'field',
      key: 'contact_details',
      fieldPath: ['en', 'email'],
      value: 'secretariat@example.test',
    })
  );
  assert.equal(response.status, 200, 'Admin can correct a contact email');
  response = await route.PUT(
    request('/api/content', {
      action: 'field',
      key: 'contact_details',
      fieldPath: ['kn', 'phone'],
      value: '+91 9876543212',
    })
  );
  assert.equal(response.status, 200, 'Admin can update the Kannada contact source independently');
  response = await route.PUT(
    request('/api/content', {
      action: 'field',
      key: 'contact_details',
      fieldPath: ['constructor', 'prototype'],
      value: 'unsafe',
    })
  );
  assert.equal(response.status, 400, 'Visual edits reject unsafe or unsupported field paths');

  response = await route.GET(request('/api/content?key=contact_details'));
  assert.equal(response.status, 200);
  assert.equal(response.body.isPublished, true);
  assert.equal(response.body.content.en.phone, '', 'A removed English phone persists in the shared CMS record');
  assert.equal(response.body.content.en.email, 'secretariat@example.test');
  assert.equal(response.body.content.kn.phone, '+91 9876543212');
  assert.equal(response.body.content.kn.email, 'old-kn@example.test', 'Unedited Kannada content is preserved');
  response = await route.GET(request('/api/content?key=contact_details'));
  assert.equal(response.body.content.en.phone, '', 'A refresh keeps the phone removed');
  assert.ok(
    revalidatedPaths.some(([path]) => path === '/en/contact') &&
      revalidatedPaths.some(([path]) => path === '/kn/contact'),
    'Visual edits invalidate both localized contact pages'
  );
  assert.ok(
    revalidatedPaths.some(([path, type]) => path === '/[locale]' && type === 'layout'),
    'Visual edits invalidate the shared locale layout and footer'
  );
  assert.ok(
    [...revisions.values()].some((revision) => revision.action === 'VISUAL_FIELD_UPDATE'),
    'Visual edits retain CMS revision history'
  );
  assert.ok(
    auditEntries.some((entry) => entry.action === 'SITE_CONTENT_VISUAL_FIELD_UPDATED'),
    'Visual edits are recorded in the existing audit log'
  );

  currentUser = { role: 'MEMBER', email: 'member@example.test' };
  response = await route.GET(request('/api/content?key=home_hero&history=true'));
  assert.equal(response.status, 403, 'Members cannot view revision history');

  console.log('CMS revision workflow: passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
