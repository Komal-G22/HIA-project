const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const key = 'siteContent:home_hero:title';
const originalEnglish = 'Original English heading';
const translations = [{
  id: 'kannada-entry',
  key,
  language: 'kn',
  sourceText: originalEnglish,
  translatedText: 'ಮೂಲ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
  reviewedText: 'ಮೂಲ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
  sourceHash: crypto.createHash('sha256').update(originalEnglish).digest('hex'),
  reviewStatus: 'REVIEWED',
  reviewedBy: 'previous-admin@example.test',
  reviewedAt: new Date('2026-01-01T00:00:00.000Z'),
}];
let contentValue = JSON.stringify({ title: originalEnglish });
const eventRecord = { id: 'event-1', title: 'Original event title' };
const eventTranslation = {
  id: 'event-kannada-entry',
  key: 'event:event-1:title',
  language: 'kn',
  sourceText: eventRecord.title,
  translatedText: 'ಮೂಲ ಕಾರ್ಯಕ್ರಮದ ಶೀರ್ಷಿಕೆ',
  reviewedText: 'ಮೂಲ ಕಾರ್ಯಕ್ರಮದ ಶೀರ್ಷಿಕೆ',
  sourceHash: crypto.createHash('sha256').update(eventRecord.title).digest('hex'),
  reviewStatus: 'REVIEWED',
};
const domTranslation = {
  id: 'dom-kannada-entry',
  key: 'dom-home-heading',
  language: 'kn',
  sourceText: 'Original DOM heading',
  translatedText: 'ಹಳೆಯ DOM ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
  reviewedText: 'ಹಳೆಯ DOM ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
  sourceHash: crypto.createHash('sha256').update('Original DOM heading').digest('hex'),
  reviewStatus: 'REVIEWED',
  reviewedBy: 'previous-admin@example.test',
  reviewedAt: new Date('2026-01-02T00:00:00.000Z'),
};
const domEnglishTranslation = {
  id: 'dom-english-entry',
  key: 'dom-home-heading',
  language: 'en',
  sourceText: 'Original DOM heading',
  translatedText: 'Original DOM heading',
  reviewedText: 'Original DOM heading',
  sourceHash: crypto.createHash('sha256').update('Original DOM heading').digest('hex'),
  reviewStatus: 'REVIEWED',
};
const autoTranslation = {
  id: 'dom-auto-entry',
  key: 'dom-auto-heading',
  language: 'kn',
  sourceText: 'Auto source heading',
  translatedText: 'ಸ್ವಯಂಚಾಲಿತ ಕರಡು',
  sourceHash: crypto.createHash('sha256').update('Auto source heading').digest('hex'),
  reviewStatus: 'AUTO',
};
const autoEnglishTranslation = {
  id: 'dom-auto-english-entry',
  key: 'dom-auto-heading',
  language: 'en',
  sourceText: 'Auto source heading',
  translatedText: 'Auto source heading',
  reviewedText: 'Auto source heading',
  sourceHash: crypto.createHash('sha256').update('Auto source heading').digest('hex'),
  reviewStatus: 'REVIEWED',
};
const missingDynamicSource = {
  id: 'dom-missing-entry',
  key: 'dom-missing-heading',
  language: 'kn',
  sourceText: 'Possibly stale dynamic source',
  translatedText: 'ಹಳೆಯ ಅನುವಾದ',
  reviewedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಅನುವಾದ',
  sourceHash: crypto.createHash('sha256').update('Possibly stale dynamic source').digest('hex'),
  reviewStatus: 'REVIEWED',
  reviewedBy: 'previous-admin@example.test',
};
const outdatedDynamicEnglish = {
  id: 'dom-outdated-english-entry',
  key: 'dom-outdated-heading',
  language: 'en',
  sourceText: 'Outdated English baseline',
  translatedText: 'Outdated English baseline',
  reviewedText: 'Outdated reviewed source',
  sourceHash: 'invalid-source-hash',
  reviewStatus: 'REVIEWED',
};
const outdatedDynamicKannada = {
  id: 'dom-outdated-kannada-entry',
  key: 'dom-outdated-heading',
  language: 'kn',
  sourceText: 'Outdated English baseline',
  translatedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಅನುವಾದ',
  reviewedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಅನುವಾದ',
  sourceHash: crypto.createHash('sha256').update('Outdated English baseline').digest('hex'),
  reviewStatus: 'REVIEWED',
  reviewedBy: 'previous-admin@example.test',
};
const currentDynamicEnglish = {
  id: 'dom-current-english-entry',
  key: 'dom-stale-heading',
  language: 'en',
  sourceText: 'Original dynamic baseline',
  translatedText: 'Original dynamic baseline',
  reviewedText: 'Current canonical dynamic source',
  sourceHash: crypto.createHash('sha256').update('Original dynamic baseline').digest('hex'),
  reviewStatus: 'REVIEWED',
};
const staleDynamicKannada = {
  id: 'dom-stale-kannada-entry',
  key: 'dom-stale-heading',
  language: 'kn',
  sourceText: 'Original dynamic baseline',
  translatedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಕನ್ನಡ',
  reviewedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಕನ್ನಡ',
  sourceHash: crypto.createHash('sha256').update('Original dynamic baseline').digest('hex'),
  reviewStatus: 'REVIEWED',
  reviewedBy: 'previous-admin@example.test',
};
translations.push(
  eventTranslation,
  domTranslation,
  domEnglishTranslation,
  autoTranslation,
  autoEnglishTranslation,
  missingDynamicSource,
  outdatedDynamicEnglish,
  outdatedDynamicKannada,
  currentDynamicEnglish,
  staleDynamicKannada
);
const audits = [];
const revalidatedPaths = [];
const cacheWarnings = [];
let currentUser = { role: 'ADMIN', email: 'admin@example.test' };
let failRevalidation = false;

const prisma = {
  translation: {
    async findMany({ where }) {
      return translations.filter((row) =>
        row.language === where.language &&
        (!where.key || (where.key.in ? where.key.in.includes(row.key) : where.key === row.key))
      );
    },
    async findFirst({ where }) {
      return translations.find((row) => row.id === where.id && row.language === where.language) || null;
    },
    async findUnique({ where }) {
      return translations.find((row) =>
        where.id
          ? row.id === where.id
          : row.key === where.key_language.key && row.language === where.key_language.language
      ) || null;
    },
    async update({ where, data }) {
      const row = translations.find((item) => item.id === where.id);
      if (!row) throw new Error('Translation not found');
      Object.assign(row, data);
      return row;
    },
    async updateMany({ where, data }) {
      const matches = translations.filter((row) =>
        (!where.id || row.id === where.id) &&
        (!where.key || row.key === where.key) &&
        (!where.language || row.language === where.language) &&
        (!where.sourceHash || row.sourceHash === where.sourceHash)
      );
      matches.forEach((row) => Object.assign(row, data));
      return { count: matches.length };
    },
    async upsert({ where, create, update }) {
      const existing = translations.find((row) =>
        row.key === where.key_language.key && row.language === where.key_language.language
      );
      if (existing) {
        Object.assign(existing, update);
        return existing;
      }
      const created = { id: 'english-entry', ...create };
      translations.push(created);
      return created;
    },
  },
  siteContent: {
    async findUnique({ where }) {
      return where.key === 'home_hero'
        ? { key: 'home_hero', value: contentValue, title: 'Homepage Hero', section: 'HOME' }
        : null;
    },
    async updateMany({ where, data }) {
      if (where.value !== contentValue) return { count: 0 };
      contentValue = data.value;
      return { count: 1 };
    },
    async findUniqueOrThrow() {
      return { key: 'home_hero', value: contentValue, title: 'Homepage Hero', section: 'HOME' };
    },
  },
  event: {
    async findUnique({ where }) {
      return where.id === eventRecord.id ? { ...eventRecord } : null;
    },
    async updateMany({ where, data }) {
      if (eventRecord.id !== where.id || eventRecord.title !== where.title) return { count: 0 };
      Object.assign(eventRecord, data);
      return { count: 1 };
    },
  },
  siteContentRevision: {
    async create() {
      return { id: 'revision' };
    },
  },
  auditLog: {
    async create({ data }) {
      audits.push(data);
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
  },
  'node:crypto': crypto,
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/auth': { getCurrentUser: async () => currentUser },
  '@/backend/services/translationService': {
    isSupportedLanguage: (language) => language === 'en' || language === 'kn',
    isValidTranslatedText(source, translated, language) {
      if (!translated.trim()) return false;
      if (translated.trim() === source.trim()) return false;
      return language !== 'kn' ||
        !/[A-Za-z]/.test(source) ||
        /[\u0C80-\u0CFF]/.test(translated);
    },
    async generateTranslationDraft({ sourceLanguage, targetLanguage }) {
      if (sourceLanguage === 'en' && targetLanguage === 'kn') return 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ';
      if (sourceLanguage === 'kn' && targetLanguage === 'en') return 'Welcome heading';
      throw new Error('Unexpected translation direction');
    },
  },
  'next/cache': {
    revalidatePath(path) {
      if (failRevalidation) throw new Error('Cache revalidation unavailable');
      revalidatedPaths.push(path);
    },
  },
};

const routePath = path.join(__dirname, '..', 'src', 'app', 'api', 'translations', 'route.ts');
const compiled = ts.transpile(fs.readFileSync(routePath, 'utf8'), {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
  esModuleInterop: true,
});
const routeModule = { exports: {} };
vm.runInNewContext(compiled, {
  exports: routeModule.exports,
  module: routeModule,
  require(specifier) {
    if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
    return dependencies[specifier];
  },
  Request,
  URL,
  console: {
    warn(...args) {
      cacheWarnings.push(args);
    },
    error: console.error,
  },
});

function request(body, method = 'PATCH') {
  return new Request('http://localhost/api/translations', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function run() {
  const { GET, PATCH } = routeModule.exports;
  const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');
  const oldReviewedText = translations[0].reviewedText;

  let response = await PATCH(request({
    action: 'generate',
    id: 'kannada-entry',
    text: originalEnglish,
    sourceLanguage: 'en',
    targetLanguage: 'kn',
    sourceHash: hash(originalEnglish),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.body.draft, 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ', 'English-to-Kannada drafts are generated');
  assert.equal(translations[0].reviewStatus, 'REVIEWED', 'Generating a draft never changes approval status');
  assert.equal(translations[0].reviewedText, oldReviewedText, 'Draft generation preserves the approved text');

  response = await PATCH(request({
    action: 'generate',
    id: 'kannada-entry',
    text: 'ಮೂಲ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
    sourceLanguage: 'kn',
    targetLanguage: 'en',
  }));
  assert.equal(response.status, 200);
  assert.equal(response.body.draft, 'Welcome heading', 'Kannada-to-English drafts are generated');

  response = await PATCH(request({
    action: 'source',
    id: 'kannada-entry',
    sourceText: 'Updated English heading',
    sourceHash: hash(originalEnglish),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.body.cacheInvalidated, true, 'Successful source saves report successful cache invalidation');
  assert.equal(JSON.parse(contentValue).title, 'Updated English heading', 'English edits update their original CMS field');
  assert.equal(translations[0].reviewStatus, 'NEEDS_REVIEW', 'English edits flag Kannada for review without overwriting it');
  assert.equal(translations[0].translatedText, oldReviewedText, 'Saving English preserves the previous Kannada value');
  assert.equal(translations[0].reviewedText, oldReviewedText, 'Saving English preserves previously approved Kannada');
  assert.equal(translations[0].reviewedBy, 'previous-admin@example.test', 'English edits preserve review attribution');
  assert.equal(translations[0].sourceHash, hash('Updated English heading'));

  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ',
    sourceHash: hash(originalEnglish),
  }));
  assert.equal(response.status, 409, 'A draft generated against an older English source cannot be approved');

  response = await GET(new Request('http://localhost/api/translations'));
  assert.equal(response.status, 200);
  const siteReview = response.body.translations.find((item) => item.id === 'kannada-entry');
  assert.equal(siteReview.sourceText, 'Updated English heading', 'Review API returns the current English source');
  assert.equal(siteReview.previousApprovedText, oldReviewedText, 'Review API returns the old approval as a reference');
  assert.equal(siteReview.aiDraftText, null, 'An outdated translation is not presented as a fresh draft');
  assert.equal(siteReview.sourceHashMatches, true);
  assert.equal(Object.hasOwn(siteReview, 'reviewedBy'), false, 'Review attribution is not exposed unnecessarily');
  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: oldReviewedText,
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 409, 'Unchanged outdated Kannada cannot be approved accidentally');

  response = await PATCH(request({
    action: 'generate',
    id: 'kannada-entry',
    text: 'Updated English heading',
    sourceLanguage: 'en',
    targetLanguage: 'kn',
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 200);
  assert.equal(translations[0].reviewStatus, 'NEEDS_REVIEW', 'Fresh AI output remains an unapproved draft');

  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.body.cacheInvalidated, true, 'Successful translation approvals report successful cache invalidation');
  assert.equal(translations[0].translatedText, 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ', 'Kannada edits save independently');
  assert.equal(translations[0].reviewedText, translations[0].translatedText, 'Explicit approval stores approved and translated text consistently');
  assert.equal(translations[0].reviewStatus, 'REVIEWED');
  assert.equal(translations[0].reviewedBy, currentUser.email);
  assert.notEqual(
    translations[0].reviewedAt.toISOString(),
    '2026-01-01T00:00:00.000Z',
    'Explicit approval refreshes the review timestamp'
  );
  assert.ok(revalidatedPaths.includes('/kn'), 'Approval invalidates the Kannada homepage');
  assert.ok(revalidatedPaths.includes('/en'), 'Approval invalidates both localized public pages');

  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: 'This is only English text.',
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 400, 'Invalid Kannada text is rejected');
  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: '   ',
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 400, 'Empty Kannada text is rejected');

  response = await GET(new Request('http://localhost/api/translations'));
  assert.equal(response.status, 200);
  const approvedReview = response.body.translations.find((item) => item.id === 'kannada-entry');
  assert.equal(approvedReview.sourceText, 'Updated English heading', 'English source persists when the editor reloads');
  assert.equal(approvedReview.currentApprovedText, 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ');
  assert.equal(approvedReview.previousApprovedText, null);
  assert.equal(audits.length, 1, 'The English CMS source change is audited');
  const autoReview = response.body.translations.find((item) => item.id === 'dom-auto-entry');
  assert.equal(autoReview.aiDraftText, 'ಸ್ವಯಂಚಾಲಿತ ಕರಡು', 'The review API labels a matching AUTO translation as a draft');
  assert.equal(autoReview.currentApprovedText, null, 'AUTO is never represented as manually approved');
  const savedContentValue = contentValue;
  contentValue = JSON.stringify({ title: 'Concurrent English source change' });
  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: 'ಇನ್ನೊಂದು ಕನ್ನಡ ಅನುವಾದ',
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 409, 'Approval is rejected if the English source changes while the editor is open');
  contentValue = savedContentValue;

  currentUser = { role: 'MEMBER', email: 'member@example.test' };
  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: 'ಅನಧಿಕೃತ ಅನುವಾದ',
    sourceHash: hash('Updated English heading'),
  }));
  assert.equal(response.status, 403, 'Only administrators can approve translations');
  currentUser = { role: 'ADMIN', email: 'admin@example.test' };

  response = await PATCH(request({
    action: 'source',
    id: 'event-kannada-entry',
    sourceText: 'Updated event title',
    sourceHash: hash('Original event title'),
  }));
  assert.equal(response.status, 200, 'Entity-backed English sources can be updated');
  assert.equal(eventRecord.title, 'Updated event title');
  assert.equal(eventTranslation.reviewStatus, 'NEEDS_REVIEW');
  assert.equal(eventTranslation.reviewedText, 'ಮೂಲ ಕಾರ್ಯಕ್ರಮದ ಶೀರ್ಷಿಕೆ', 'Entity edits preserve prior approved Kannada');
  response = await PATCH(request({
    id: 'event-kannada-entry',
    translatedText: 'ನವೀಕರಿಸಿದ ಕಾರ್ಯಕ್ರಮದ ಶೀರ್ಷಿಕೆ',
    sourceHash: hash('Original event title'),
  }));
  assert.equal(response.status, 409, 'An entity translation cannot be approved against its previous source');
  response = await PATCH(request({
    id: 'event-kannada-entry',
    translatedText: 'ನವೀಕರಿಸಿದ ಕಾರ್ಯಕ್ರಮದ ಶೀರ್ಷಿಕೆ',
    sourceHash: hash('Updated event title'),
  }));
  assert.equal(response.status, 200, 'A fresh entity translation can be explicitly approved');
  assert.equal(response.body.success, true);
  assert.equal(response.body.cacheInvalidated, true);
  assert.ok(revalidatedPaths.includes('/kn/events'), 'Entity approvals invalidate the public events route');
  failRevalidation = true;
  response = await PATCH(request({
    id: 'event-kannada-entry',
    translatedText: 'ನವೀಕರಿಸಿದ ಕಾರ್ಯಕ್ರಮದ ಶೀರ್ಷಿಕೆ',
    sourceHash: hash('Updated event title'),
  }));
  assert.equal(response.status, 200, 'A cache failure does not turn a successful approval into a database failure');
  assert.equal(response.body.success, true);
  assert.equal(response.body.cacheInvalidated, false, 'Failed approval cache invalidation is reported accurately');
  assert.equal(eventTranslation.reviewStatus, 'REVIEWED', 'The approved database record remains saved after cache failure');
  failRevalidation = false;
  assert.equal(cacheWarnings.length, 1, 'Cache invalidation failures are logged');

  const priorDomReviewDate = domTranslation.reviewedAt;
  failRevalidation = true;
  response = await PATCH(request({
    action: 'source',
    id: 'dom-kannada-entry',
    sourceText: 'Updated DOM heading',
    sourceHash: hash('Original DOM heading'),
  }));
  assert.equal(response.status, 200, 'DOM English overrides can be updated');
  assert.equal(response.body.success, true, 'A cache failure does not undo a successful database save');
  assert.equal(response.body.cacheInvalidated, false, 'A failed cache refresh is reported accurately');
  assert.equal(domTranslation.sourceText, 'Updated DOM heading');
  assert.equal(domTranslation.reviewStatus, 'NEEDS_REVIEW');
  assert.equal(domTranslation.reviewedText, 'ಹಳೆಯ DOM ಕನ್ನಡ ಶೀರ್ಷಿಕೆ', 'DOM edits preserve previous approved Kannada');
  assert.equal(domTranslation.reviewedBy, 'previous-admin@example.test', 'DOM edits preserve prior review attribution');
  assert.equal(domTranslation.reviewedAt, priorDomReviewDate, 'DOM edits preserve the previous review timestamp');
  assert.equal(
    translations.find((item) => item.key === 'dom-home-heading' && item.language === 'en').reviewedText,
    'Updated DOM heading',
    'The current English DOM override is retained separately'
  );
  failRevalidation = false;
  response = await PATCH(request({
    id: 'dom-kannada-entry',
    translatedText: 'ಹೊಸ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
    sourceHash: hash('Updated DOM heading'),
  }));
  assert.equal(response.status, 200, 'Current dynamic Kannada can be explicitly approved');
  assert.equal(response.body.cacheInvalidated, true);
  assert.equal(domTranslation.reviewedText, 'ಹೊಸ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ');
  response = await GET(new Request('http://localhost/api/translations'));
  const domReview = response.body.translations.find((item) => item.id === 'dom-kannada-entry');
  assert.equal(domReview.sourceText, 'Updated DOM heading');
  assert.equal(domReview.sourceVerified, true);
  assert.equal(domReview.sourceHashMatches, true);
  assert.equal(domReview.previousApprovedText, null);
  assert.ok(revalidatedPaths.includes('/kn'), 'DOM source edits invalidate the localized homepage');

  response = await GET(new Request('http://localhost/api/translations'));
  const missingSourceReview = response.body.translations.find((item) => item.id === 'dom-missing-entry');
  assert.equal(missingSourceReview.sourceVerified, false);
  assert.equal(missingSourceReview.sourceText, null, 'An unverified dynamic source is never presented as current');
  assert.equal(missingSourceReview.currentSourceHash, null);
  assert.equal(missingSourceReview.currentApprovedText, null);
  const outdatedSourceReview = response.body.translations.find((item) => item.id === 'dom-outdated-kannada-entry');
  assert.equal(outdatedSourceReview.sourceVerified, false);
  assert.equal(outdatedSourceReview.sourceText, null, 'An outdated English override is not treated as canonical');
  assert.equal(outdatedSourceReview.currentApprovedText, null);
  response = await PATCH(request({
    id: 'dom-missing-entry',
    translatedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಅನುವಾದ',
    sourceHash: hash('Possibly stale dynamic source'),
  }));
  assert.equal(response.status, 409, 'Approval is rejected when a dynamic English source is missing');
  assert.equal(missingDynamicSource.reviewedText, 'ಹಳೆಯ ಅನುಮೋದಿತ ಅನುವಾದ');
  response = await PATCH(request({
    action: 'source',
    id: 'dom-missing-entry',
    sourceText: 'Unverified proposed English source',
    sourceHash: hash('Possibly stale dynamic source'),
  }));
  assert.equal(response.status, 409, 'An unverified dynamic source cannot be treated as the current source for editing');
  assert.equal(missingDynamicSource.sourceText, 'Possibly stale dynamic source');
  response = await PATCH(request({
    id: 'dom-outdated-kannada-entry',
    translatedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಅನುವಾದ',
    sourceHash: hash('Outdated reviewed source'),
  }));
  assert.equal(response.status, 409, 'Approval is rejected when the stored dynamic English source is outdated');
  assert.equal(outdatedDynamicKannada.reviewStatus, 'REVIEWED');
  response = await PATCH(request({
    id: 'dom-stale-kannada-entry',
    translatedText: 'ಹಳೆಯ ಅನುಮೋದಿತ ಕನ್ನಡ',
    sourceHash: hash('Current canonical dynamic source'),
  }));
  assert.equal(response.status, 409, 'Previously approved Kannada cannot be re-approved against a newer verified dynamic source');
  assert.equal(staleDynamicKannada.reviewedText, 'ಹಳೆಯ ಅನುಮೋದಿತ ಕನ್ನಡ');
  assert.equal(cacheWarnings.length, 2, 'Source cache invalidation failures are logged');

  const adminContent = fs.readFileSync(
    path.join(__dirname, '..', 'src', 'app', '(dashboard)', 'admin', 'content', 'page.tsx'),
    'utf8'
  );
  assert.match(adminContent, /item\.currentApprovedText \|\| item\.aiDraftText \|\| ''/);
  assert.doesNotMatch(adminContent, /item\.reviewedText \|\| item\.translatedText \|\| ''/);
  assert.match(adminContent, /Kannada draft — not approved/);
  assert.match(adminContent, /Previous approved Kannada — outdated reference/);
  assert.match(adminContent, /Save Kannada \/ Approve/);
  assert.match(adminContent, /text\.trim\(\) === item\.previousApprovedText\?\.trim\(\)/);
  assert.match(adminContent, /Current English source could not be verified/);
  assert.match(adminContent, /public page cache refresh failed/);
  assert.match(adminContent, /cacheInvalidated: data\.cacheInvalidated === true/);

  console.log('Translation management: passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
