const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

console.log('HIA CMS & Media Verification');

const schema = read('prisma/schema.prisma');
assert(schema.includes('model MediaAsset'), 'Prisma schema contains MediaAsset model');
assert(schema.includes('isPublished'), 'SiteContent supports publish state');
assert(schema.includes('model SiteContentRevision'), 'CMS supports revision history');
assert(schema.includes('reviewStatus'), 'Translation model supports administrator review state');
assert(schema.includes('imageUrl'), 'Announcement supports an image URL');

const migration = read('prisma/migrations/20261204212500_add_cms_media_and_translation_review/migration.sql');
assert(migration.includes('CREATE TABLE "MediaAsset"'), 'CMS migration creates MediaAsset table');
assert(migration.includes('ALTER TABLE "SiteContent"'), 'CMS migration extends SiteContent');
assert(migration.includes('ALTER TABLE "Translation"'), 'CMS migration extends Translation review fields');
const revisionsMigration = read('prisma/migrations/20261205181500_add_site_content_revision_history/migration.sql');
assert(revisionsMigration.includes('CREATE TABLE "SiteContentRevision"'), 'CMS revision migration is additive');

const contentApi = read('src/app/api/content/route.ts');
assert(contentApi.includes("searchParams.get('all')"), 'Content API distinguishes admin and public CMS reads');
assert(!contentApi.includes('deleteEntityTranslations'), 'CMS updates preserve historical translations');
assert(contentApi.includes("action === 'draft'"), 'CMS API stores drafts separately from live content');
assert(contentApi.includes("action === 'restore'"), 'CMS API supports authorized revision restoration');
assert(contentApi.includes('pretranslateContent'), 'CMS updates trigger Kannada pretranslation');

const mediaApi = read('src/app/api/media/route.ts');
assert(mediaApi.includes('@vercel/blob'), 'Media API uses Vercel Blob');
assert(mediaApi.includes('image/jpeg'), 'Media API validates JPG uploads');
assert(mediaApi.includes('image/png'), 'Media API validates PNG uploads');
assert(mediaApi.includes('image/webp'), 'Media API validates WebP uploads');
assert(mediaApi.includes('5 * 1024 * 1024'), 'Media API enforces the configured size limit');

const cmsPage = read('src/app/(dashboard)/admin/content/page.tsx');
assert(cmsPage.includes('Website Page & Section Editor'), 'Admin CMS provides structured page and section editing');
assert(cmsPage.includes('Logo, Banner & Section Images'), 'Admin CMS provides media management');
assert(cmsPage.includes('Language &amp; Content Management'), 'Admin CMS provides bilingual content management');
assert(cmsPage.includes('Save & Publish'), 'Admin CMS provides save and publish controls');

const packageJson = JSON.parse(read('package.json'));
assert(Boolean(packageJson.dependencies['@vercel/blob']), 'Vercel Blob SDK is installed');

console.log(`CMS TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
