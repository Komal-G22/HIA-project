const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const siteContent = new Map();
const revisions = [];
const auditEntries = [];
let currentUser = null;

const contentDelegate = {
  async findUnique({ where }) {
    const record = siteContent.get(where.key);
    return record ? structuredClone(record) : null;
  },
  async upsert({ where, update, create }) {
    const previous = siteContent.get(where.key);
    const record = { id: previous?.id || `content-${where.key}`, ...previous, ...(previous ? update : create) };
    siteContent.set(where.key, structuredClone(record));
    return structuredClone(record);
  },
};
const tx = {
  siteContent: contentDelegate,
  siteContentRevision: {
    async create({ data }) { revisions.push(structuredClone(data)); return { id: `revision-${revisions.length}`, ...data }; },
  },
  auditLog: {
    async create({ data }) { auditEntries.push(structuredClone(data)); return data; },
  },
};
const prisma = { ...tx, async $transaction(callback) { return callback(tx); } };
const categories = [
  'key_people',
  'previous_leaders',
  'management_committee',
  'advisory_team',
];
const nextResponse = {
  json(body, init = {}) {
    return new Response(JSON.stringify(body), { status: init.status || 200, headers: init.headers });
  },
};

const source = fs.readFileSync(path.join(root, 'src/app/api/leadership/route.ts'), 'utf8');
const compiled = ts.transpile(source, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
  esModuleInterop: true,
});
const loaded = { exports: {} };
new Function('require', 'module', 'exports', compiled)((specifier) => {
  if (specifier === 'crypto') return require('node:crypto');
  if (specifier === 'next/server') return { NextResponse: nextResponse };
  if (specifier === 'next/cache') return { revalidatePath() {} };
  if (specifier === '@/backend/db') return { __esModule: true, default: prisma };
  if (specifier === '@/backend/auth') return { async getCurrentUser() { return currentUser; } };
  if (specifier === '@/lib/shared/validation') return { isRecord: (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value)) };
  if (specifier === '@/lib/cms/leadership') return {
    LEADERSHIP_CATEGORIES: {
      key_people: 'Key People',
      previous_leaders: 'Previous Leaders of HIA',
      management_committee: 'Management Committee (2026–2028)',
      advisory_team: 'Advisory Team',
    },
    LEADERSHIP_CATEGORY_IDS: categories,
    emptyLeadershipCategories() {
      return Object.fromEntries(categories.map((id) => [id, { description: { en: '', kn: '' }, members: [] }]));
    },
  };
  throw new Error(`Unexpected import: ${specifier}`);
}, loaded, loaded.exports);

const route = loaded.exports;

async function json(response) { return response.json(); }
async function request(method, body, url = 'https://hia.local/api/leadership') {
  return route[method](new Request(url, {
    method,
    ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  }));
}

async function run() {
  siteContent.set('management_committee_2026_2028', {
    id: 'legacy-committee',
    key: 'management_committee_2026_2028',
    isPublished: true,
    value: JSON.stringify([
      { name: 'Legacy Committee One', role: 'Chair', company: 'Legacy Company' },
      { name: 'Legacy Committee Two', role: 'Member', company: 'Second Company' },
    ]),
  });

  assert.equal((await request('GET', undefined, 'https://hia.local/api/leadership?all=true')).status, 403);
  assert.equal((await request('POST', { action: 'member.create', category: 'key_people', member: {} })).status, 403);

  const publicLegacy = await json(await request('GET', undefined, 'https://hia.local/api/leadership?locale=en'));
  assert.equal(Object.keys(publicLegacy.categories).length, 4);
  assert.equal(publicLegacy.categories.management_committee.members[0].name, 'Legacy Committee One');
  assert.equal(publicLegacy.categories.key_people.members.length, 0);

  currentUser = { id: 'admin-1', email: 'admin@example.test', role: 'ADMIN' };
  const adminInitial = await json(await request('GET', undefined, 'https://hia.local/api/leadership?all=true'));
  assert.equal(adminInitial.data.categories.management_committee.members.length, 2);
  assert.deepEqual(Object.keys(adminInitial.data.categories).sort(), [...categories].sort());

  const idsByCategory = {};
  for (const [index, category] of categories.entries()) {
    const response = await request('POST', {
      action: 'member.create',
      category,
      member: {
        name: `Test Member ${index + 1}`,
        designation: `Test Designation ${index + 1}`,
        biography: { en: 'English biography', kn: 'ಕನ್ನಡ ಜೀವನಚರಿತ್ರೆ' },
        photoUrl: 'https://hia-test.blob.vercel-storage.com/member.webp',
        isPublished: true,
        sortOrder: 0,
      },
    });
    assert.equal(response.status, 200);
    idsByCategory[category] = (await json(response)).result.id;
    const second = await request('POST', {
      action: 'member.create', category,
      member: {
        name: `Second Member ${index + 1}`,
        designation: 'Additional Designation',
        biography: { en: '', kn: '' }, photoUrl: '', isPublished: true,
      },
    });
    assert.equal(second.status, 200);
  }

  assert.equal((await request('POST', { action: 'member.create', category: 'fake_category', member: {} })).status, 400);
  assert.equal((await request('POST', { action: 'member.create', category: 'key_people', member: { name: 'X', designation: '', biography: { en: '', kn: '' } } })).status, 400);

  const firstId = idsByCategory.key_people;
  const updated = await request('PATCH', {
    action: 'member.update', category: 'key_people', id: firstId,
    member: {
      name: 'Updated Member Name', designation: 'Updated Designation',
      biography: { en: 'Updated English biography', kn: 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಜೀವನಚರಿತ್ರೆ' },
      photoUrl: 'https://hia-test.blob.vercel-storage.com/replaced.webp',
      sortOrder: 0, isPublished: true,
    },
  });
  assert.equal(updated.status, 200);
  assert.equal((await json(updated)).result.photoUrl, 'https://hia-test.blob.vercel-storage.com/replaced.webp');

  const keyPeople = (await json(await request('GET', undefined, 'https://hia.local/api/leadership?all=true'))).data.categories.key_people.members;
  const reordered = await request('PATCH', {
    action: 'member.reorder', category: 'key_people', memberIds: [keyPeople[1].id, keyPeople[0].id],
  });
  assert.equal(reordered.status, 200);
  const afterReorder = (await json(await request('GET', undefined, 'https://hia.local/api/leadership?all=true'))).data.categories.key_people.members;
  assert.equal(afterReorder[0].id, keyPeople[1].id);
  assert.equal(afterReorder[0].sortOrder, 0);

  const unpublished = await request('PATCH', {
    action: 'member.update', category: 'key_people', id: firstId,
    member: { ...afterReorder.find((member) => member.id === firstId), isPublished: false },
  });
  assert.equal(unpublished.status, 200);
  let publicData = await json(await request('GET', undefined, 'https://hia.local/api/leadership?locale=kn'));
  assert.equal(publicData.categories.key_people.members.length, 1);
  assert.equal(publicData.categories.key_people.members[0].name, 'Second Member 1');

  const description = await request('PATCH', {
    action: 'category.update', category: 'key_people',
    description: { en: 'Key People description', kn: 'ಪ್ರಮುಖ ವ್ಯಕ್ತಿಗಳ ವಿವರಣೆ' },
  });
  assert.equal(description.status, 200);
  publicData = await json(await request('GET', undefined, 'https://hia.local/api/leadership?locale=kn'));
  assert.equal(publicData.categories.key_people.description, 'ಪ್ರಮುಖ ವ್ಯಕ್ತಿಗಳ ವಿವರಣೆ');

  const republished = await request('PATCH', {
    action: 'member.update', category: 'key_people', id: firstId,
    member: { ...afterReorder.find((member) => member.id === firstId), isPublished: true },
  });
  assert.equal(republished.status, 200);

  const toDelete = afterReorder[0];
  const deleted = await request('DELETE', { action: 'member.delete', category: 'key_people', id: toDelete.id });
  assert.equal(deleted.status, 200);
  const remaining = (await json(await request('GET', undefined, 'https://hia.local/api/leadership?all=true'))).data.categories.key_people.members;
  assert.equal(remaining.some((member) => member.id === toDelete.id), false);

  assert.equal(siteContent.get('management_committee_2026_2028').value.includes('Legacy Committee One'), true, 'Legacy committee CMS record remains unchanged');
  assert.ok(revisions.length >= 12, 'Each change is captured in CMS revision history');
  assert.ok(auditEntries.length >= 12, 'Each change is recorded in the audit log');
  currentUser = null;
  assert.equal((await request('PATCH', { action: 'category.update', category: 'advisory_team', description: { en: 'x', kn: 'y' } })).status, 403);
  console.log('Leadership API tests passed (mocked CMS database; no production access).');
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
