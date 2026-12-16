// Mocked route/service regressions for public image URL retrieval and publication filtering.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const current = {
  companies: [{
    id: 'company-a', name: 'Company A', membershipNo: 'HIA001', sector: 'Manufacturing',
    logo: 'https://blob.example/new-logo.webp', overview: '', description: '', productsServices: '',
    address: 'Harohalli', website: null, status: 'ACTIVE', isPublic: true,
    establishedYear: null, employeeCount: null, gallery: JSON.stringify([
      { url: 'https://blob.example/gallery-new.webp', caption: 'Factory' },
    ]), opportunities: [],
  }],
  content: { key: 'home_cms', value: JSON.stringify({ gallery: [{ image: 'https://blob.example/published.webp' }] }), isPublished: true },
  mediaAssets: [
    { id: 'logo-asset', key: 'logo', url: 'https://blob.example/site-logo.webp', isRemoved: false },
    { id: 'draft-logo', key: 'logo', url: 'https://blob.example/draft-logo.webp', isRemoved: false },
    { id: 'draft-asset', key: 'home_cms', url: 'https://blob.example/draft-only.webp', isRemoved: false },
  ],
};
const findManyCalls = [];
let currentUser = null;
let failCompanyImageUpload = false;
const mediaRows = [];
const eventRecord = {
  id: 'event-a', slug: 'event-a', isPublicVisible: false, isParticipantNamesPublic: false,
  registrations: [], maxCapacity: 20, bannerImage: 'https://blob.example/event-draft.webp',
};
const prisma = {
  event: { async findFirst() { return eventRecord; } },
  company: {
    async count() { return current.companies.length; },
    async findMany(args) {
      if (args.distinct?.includes('sector')) return [...new Set(current.companies.map(({ sector }) => sector))].map((sector) => ({ sector }));
      findManyCalls.push(args);
      return current.companies.map((company) => ({ ...company }));
    },
    async findFirst() { return current.companies[0] || null; },
    async findUnique({ where }) { return current.companies.find((company) => company.id === where.id) || null; },
    async update({ where, data }) {
      const company = current.companies.find((row) => row.id === where.id);
      Object.assign(company, data);
      return company;
    },
  },
  auditLog: { async create() { return { id: 'audit-id' }; } },
  siteContent: {
    async findUnique() { return current.content; },
    async findMany() { return [{ value: JSON.stringify({ logo: 'https://blob.example/site-logo.webp' }) }]; },
  },
  mediaAsset: {
    async findFirst({ where }) { return mediaRows.find((asset) => asset.key === where.key && asset.pathname === where.pathname) || null; },
    async create({ data }) { const asset = { id: `asset-${mediaRows.length + 1}`, ...data, isRemoved: false }; mediaRows.push(asset); return asset; },
    async findMany(args) {
      findManyCalls.push(args);
      return current.mediaAssets
        .filter((asset) => asset.key === args.where.key && !asset.isRemoved)
        .slice(0, args.take);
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
function load(relativePath, dependencies) {
  const mod = { exports: {} };
  vm.runInNewContext(compile(relativePath), {
    exports: mod.exports, module: mod,
    require(specifier) {
      if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
      return dependencies[specifier];
    },
    console, Promise, Object, Array, Date, Number, String, URL, JSON, RegExp, Boolean, Error, Map, Set, File,
    process: { env: { BLOB_READ_WRITE_TOKEN: 'mock-token', NODE_ENV: 'test' }, cwd: () => '/mock-workspace' },
  });
  return mod.exports;
}
const NextResponse = { json: (body, init = {}) => ({ body, status: init.status || 200, headers: init.headers || {} }) };

async function run() {
  const service = load('backend/services/memberService.ts', {
    '../db/client': { __esModule: true, default: prisma },
    '../utils/logger': { logAuditEvent: async () => undefined },
  });
  const directory = await service.getPublicMembersDirectory({ page: 1, limit: 15 });
  assert.equal(directory.companies[0].logo, 'https://blob.example/new-logo.webp', 'directory reads the latest authoritative company logo');
  assert.equal(directory.companies[0].profileSlug, 'HIA001');
  assert.equal(findManyCalls[0].where.AND[0].isPublic, true, 'directory keeps public visibility filtering');
  assert.equal(findManyCalls[0].where.AND[0].status, 'ACTIVE', 'directory keeps approval/status filtering');
  current.companies[0].logo = null;
  const afterLogoRemoval = await service.getPublicMembersDirectory({ page: 1, limit: 15 });
  assert.equal(afterLogoRemoval.companies[0].logo, null, 'directory reflects logo removal from the authoritative company row');
  current.companies[0].logo = 'https://blob.example/new-logo.webp';

  const auth = { getCurrentUser: async () => currentUser };
  const memberRoute = load('src/app/api/members/[id]/route.ts', {
    'next/server': { NextResponse },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': auth,
    '@prisma/client': { Prisma: {} },
    '@/lib/shared/validation': load('lib/shared/validation.ts', {}),
  });
  const memberResponse = await memberRoute.GET(new Request('http://local/api/members/HIA001'), { params: Promise.resolve({ id: 'HIA001' }) });
  assert.equal(memberResponse.status, 200);
  assert.equal(memberResponse.body.company.logo, 'https://blob.example/new-logo.webp', 'public company profile reads current logo');
  assert.equal(memberResponse.body.company.gallery[0].url, 'https://blob.example/gallery-new.webp', 'public company profile reads saved gallery URLs');
  assert.equal(memberResponse.headers['Cache-Control'], 'no-store, max-age=0', 'company detail response prevents stale client/CDN data');

  const uploadRoute = load('src/app/api/members/[id]/images/route.ts', {
    'next/server': { NextResponse },
    '@vercel/blob': { put: async (pathname) => { if (failCompanyImageUpload) throw new Error('storage unavailable'); return { url: `https://blob.example/${pathname}`, pathname }; } },
    crypto,
    'fs/promises': { mkdir: async () => undefined, writeFile: async () => undefined },
    path: { join: (...parts) => parts.join('/') },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': auth,
  });
  currentUser = { id: 'member-a', role: 'MEMBER', companyId: 'company-a', email: 'member@example.com' };
  const uploadForm = new FormData();
  uploadForm.append('kind', 'logo');
  uploadForm.append('file', new File([new Uint8Array([0xff, 0xd8, 0xff, 0x00])], 'new-logo.jpg', { type: 'image/jpeg' }));
  currentUser = null;
  const anonymousUpload = await uploadRoute.POST(new Request('http://local/api/members/company-a/images', { method: 'POST', body: uploadForm }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(anonymousUpload.status, 401, 'anonymous user cannot upload company media');
  currentUser = { id: 'member-a', role: 'MEMBER', companyId: 'company-a', email: 'member@example.com' };
  const uploadResponse = await uploadRoute.POST(new Request('http://local/api/members/company-a/images', { method: 'POST', body: uploadForm }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(uploadResponse.status, 200, 'authenticated member image upload route returns a persistent Blob URL');
  const uploadedUrl = uploadResponse.body.url;
  assert.ok(uploadedUrl.startsWith('https://blob.example/hia-companies/company-a/logo/'), 'upload path targets Blob storage and uses a content hash');
  const otherCompanyForm = new FormData();
  otherCompanyForm.append('file', new File([new Uint8Array([0xff, 0xd8, 0xff, 0x00])], 'other.jpg', { type: 'image/jpeg' }));
  const otherCompanyUpload = await uploadRoute.POST(new Request('http://local/api/members/company-b/images', { method: 'POST', body: otherCompanyForm }), { params: Promise.resolve({ id: 'company-b' }) });
  assert.equal(otherCompanyUpload.status, 403, 'member cannot upload to another company by changing the route ID');
  currentUser = { id: 'applicant', role: 'APPLICANT', companyId: 'company-a', email: 'applicant@example.com' };
  const applicantUpload = await uploadRoute.POST(new Request('http://local/api/members/company-a/images', { method: 'POST', body: otherCompanyForm }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(applicantUpload.status, 403, 'applicant cannot use the member company image upload');
  currentUser = { id: 'member-a', role: 'MEMBER', companyId: 'company-a', email: 'member@example.com' };
  current.companies[0].status = 'SUSPENDED';
  const inactiveUpload = await uploadRoute.POST(new Request('http://local/api/members/company-a/images', { method: 'POST', body: otherCompanyForm }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(inactiveUpload.status, 403, 'inactive company membership cannot upload profile media');
  current.companies[0].status = 'ACTIVE';
  const invalidForm = new FormData();
  invalidForm.append('file', new File(['not an image'], 'wrong.jpg', { type: 'image/jpeg' }));
  const invalidUpload = await uploadRoute.POST(new Request('http://local/api/members/company-a/images', { method: 'POST', body: invalidForm }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(invalidUpload.status, 400, 'invalid image signatures are rejected before persistence');
  failCompanyImageUpload = true;
  const failedUpload = await uploadRoute.POST(new Request('http://local/api/members/company-a/images', { method: 'POST', body: otherCompanyForm }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(failedUpload.status, 500, 'storage failures return a handled error response');
  failCompanyImageUpload = false;
  const saveResponse = await memberRoute.PATCH(new Request('http://local/api/members/company-a', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ logo: uploadedUrl }),
  }), { params: Promise.resolve({ id: 'company-a' }) });
  assert.equal(saveResponse.status, 200, 'member profile API saves uploaded URL to the company record');
  assert.equal(current.companies[0].logo, uploadedUrl, 'database update stores the exact uploaded URL');
  const directoryAfterUpload = await service.getPublicMembersDirectory({ page: 1, limit: 15 });
  assert.equal(directoryAfterUpload.companies[0].logo, uploadedUrl, 'directory exposes the same saved URL');
  const detailAfterUpload = await memberRoute.GET(new Request('http://local/api/members/HIA001'), { params: Promise.resolve({ id: 'HIA001' }) });
  assert.equal(detailAfterUpload.body.company.logo, uploadedUrl, 'public profile exposes the same saved URL');
  currentUser = null;

  const contentRoute = load('src/app/api/content/route.ts', {
    'next/server': { NextResponse, after: (callback) => callback() },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': auth,
    '@/backend/services/translationService': { pretranslateContent: async () => undefined },
    '@/lib/shared/validation': load('lib/shared/validation.ts', {}),
  });
  let cmsResponse = await contentRoute.GET(new Request('http://local/api/content?key=home_cms'));
  assert.equal(cmsResponse.body.content.gallery[0].image, 'https://blob.example/published.webp', 'published CMS response returns its image URL');
  current.content = { ...current.content, isPublished: false };
  cmsResponse = await contentRoute.GET(new Request('http://local/api/content?key=home_cms'));
  assert.equal(cmsResponse.body.content, null, 'unpublished CMS content and its image references are hidden');

  const eventRoute = load('src/app/api/events/[id]/route.ts', {
    'next/server': { NextResponse, after: (callback) => callback() },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': auth,
    '@/backend/services/translationService': { pretranslateContent: async () => undefined },
    '@/backend/utils/logger': { logAuditEvent: async () => undefined },
  });
  let eventResponse = await eventRoute.GET(new Request('http://local/api/events/event-a'), { params: Promise.resolve({ id: 'event-a' }) });
  assert.equal(eventResponse.status, 404, 'unpublished event and its banner stay hidden from public detail API');
  eventRecord.isPublicVisible = true;
  eventResponse = await eventRoute.GET(new Request('http://local/api/events/event-a'), { params: Promise.resolve({ id: 'event-a' }) });
  assert.equal(eventResponse.body.event.bannerImage, 'https://blob.example/event-draft.webp', 'public event detail returns the published banner URL');
  assert.equal(eventResponse.headers['Cache-Control'], 'no-store, max-age=0', 'event detail image response is not cached');
  eventRecord.isPublicVisible = false;
  currentUser = { role: 'ADMIN' };
  eventResponse = await eventRoute.GET(new Request('http://local/api/events/event-a'), { params: Promise.resolve({ id: 'event-a' }) });
  assert.equal(eventResponse.status, 200, 'administrator retains access to unpublished event previews');
  currentUser = null;

  const mediaRoute = load('src/app/api/media/route.ts', {
    'next/server': { NextResponse },
    '@vercel/blob': { put: async () => ({}) },
    crypto: { createHash: () => ({ update: () => ({ digest: () => 'hash' }) }) },
    'fs/promises': { mkdir: async () => undefined, writeFile: async () => undefined },
    path: { join: (...parts) => parts.join('/') },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': auth,
  });
  const forbiddenListing = await mediaRoute.GET(new Request('http://local/api/media?public=true'));
  assert.equal(forbiddenListing.body.assets.length, 0, 'public media endpoint does not enumerate unpublished CMS asset URLs');
  const logoListing = await mediaRoute.GET(new Request('http://local/api/media?public=true&key=logo'));
  assert.equal(logoListing.body.assets.length, 1, 'only published logo references are listed publicly');
  assert.equal(logoListing.body.assets[0].url, 'https://blob.example/site-logo.webp', 'shared published logo remains available while draft logo URL stays hidden');

  console.log('public-image-visibility-test: all assertions passed (mocked database/routes)');
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
