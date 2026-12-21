const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const cache = new Map();
let geminiRequests = 0;

const prisma = {
  translation: {
    async findMany({ where }) {
      return where.key.in
        .map((key) => cache.get(`${where.language}:${key}`))
        .filter(Boolean);
    },
    upsert({ where, create, update }) {
      const { key, language } = where.key_language;
      const cacheKey = `${language}:${key}`;
      const existing = cache.get(cacheKey);
      cache.set(cacheKey, {
        key,
        language,
        ...(existing ? { ...existing, ...update } : create),
      });
      return Promise.resolve();
    },
  },
  async $transaction(operations) {
    await Promise.all(operations);
  },
};

class MockGoogleGenAI {
  constructor() {
    this.models = {
      async generateContent({ contents }) {
        geminiRequests += 1;
        await new Promise((resolve) => setTimeout(resolve, 25));
        if (contents.includes('Translate the supplied content')) {
          return { text: contents.includes('into Kannada') ? 'ಕನ್ನಡ draft' : 'English draft' };
        }
        const sourceItems = JSON.parse(
          contents.split('English source items:\n')[1]
        );
        return {
          text: JSON.stringify({
            translations: sourceItems.map(({ key }) => ({
              key,
              translatedText: 'ಕನ್ನಡ ಅನುವಾದ',
            })),
          }),
        };
      },
    };
  }
}

function transpile(filePath) {
  return ts.transpile(fs.readFileSync(filePath, 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
}

const privacyModule = { exports: {} };
vm.runInNewContext(transpile(path.join(root, 'lib/shared/translationPrivacy.ts')), {
  exports: privacyModule.exports,
  module: privacyModule,
});

const serviceModule = { exports: {} };
const serviceRequire = (specifier) => {
  if (specifier === 'server-only') return {};
  if (specifier === 'crypto') return crypto;
  if (specifier === '@google/genai') {
    return { GoogleGenAI: MockGoogleGenAI };
  }
  if (specifier === '../db/client') {
    return { __esModule: true, default: prisma };
  }
  if (specifier === '@/lib/shared/translationPrivacy') {
    return privacyModule.exports;
  }
  throw new Error(`Unexpected translation-service dependency: ${specifier}`);
};

const originalGeminiKey = process.env.GEMINI_API_KEY;
process.env.GEMINI_API_KEY = 'test-key-not-a-real-credential';
vm.runInNewContext(transpile(path.join(root, 'backend/services/translationService.ts')), {
  exports: serviceModule.exports,
  module: serviceModule,
  require: serviceRequire,
  process,
  console,
  setTimeout,
  Math,
  Promise,
  Map,
  Object,
  Array,
});

async function run() {
  const service = serviceModule.exports;
  const item = { key: 'test:shared', text: 'Complete source sentence.' };

  const [first, concurrent] = await Promise.all([
    service.translateBatch({ items: [item], language: 'kn' }),
    service.translateBatch({ items: [item], language: 'kn' }),
  ]);
  assert.equal(first[item.key], item.text, 'A cache miss safely falls back to current English while creating an AUTO draft');
  assert.equal(concurrent[item.key], item.text, 'Concurrent requests share the same safe fallback');
  assert.equal(geminiRequests, 1, 'Concurrent identical requests share Gemini work');
  const initialDraft = cache.get(`kn:${item.key}`);
  assert.equal(initialDraft.reviewStatus, 'AUTO', 'Generated translations remain saved as admin-review drafts');
  assert.equal(
    initialDraft.sourceHash,
    crypto.createHash('sha256').update(item.text).digest('hex'),
    'Generated drafts are saved against the current English source'
  );
  const requestsBeforeRefresh = geminiRequests;
  const afterRefresh = await service.translateBatch({ items: [item], language: 'kn' });
  assert.equal(afterRefresh[item.key], item.text, 'An AUTO draft is not publicly served');
  assert.equal(geminiRequests, requestsBeforeRefresh, 'An existing AUTO draft waits for administrator review');

  const cachedTranslation = cache.get(`kn:${item.key}`);
  cache.set(`kn:${item.key}`, {
    ...cachedTranslation,
    reviewStatus: 'REVIEWED',
    reviewedText: 'ಮಾನವ ಪರಿಶೀಲಿಸಿದ ಅನುವಾದ',
  });
  const reviewed = await service.translateBatch({ items: [item], language: 'kn' });
  assert.equal(reviewed[item.key], 'ಮಾನವ ಪರಿಶೀಲಿಸಿದ ಅನುವಾದ');
  assert.equal(geminiRequests, 1, 'Current approved translations bypass Gemini');

  const changedSource = {
    key: item.key,
    text: 'Updated complete source sentence.',
  };
  const updated = await service.translateBatch({
    items: [changedSource],
    language: 'kn',
  });
  assert.equal(updated[item.key], changedSource.text, 'A newly generated draft does not publish over a previously approved translation');
  assert.equal(geminiRequests, 2, 'Changed source invalidates the cached translation');
  assert.equal(
    cache.get(`kn:${item.key}`).reviewedText,
    'ಮಾನವ ಪರಿಶೀಲಿಸಿದ ಅನುವಾದ',
    'Automatic regeneration preserves the approved translation'
  );
  assert.equal(
    cache.get(`kn:${item.key}`).reviewStatus,
    'STALE',
    'Changed sources flag approved translations for administrator review'
  );
  assert.equal(
    (await service.translateBatch({ items: [changedSource], language: 'kn' }))[item.key],
    changedSource.text,
    'A STALE translation falls back to the latest English source'
  );

  const needsReview = { key: 'test:needs-review', text: 'Latest English source.' };
  cache.set(`kn:${needsReview.key}`, {
    key: needsReview.key,
    language: 'kn',
    sourceText: needsReview.text,
    translatedText: 'ಹಳೆಯ ಕನ್ನಡ ಅನುವಾದ',
    reviewedText: 'ಹಿಂದಿನ ಅನುಮೋದಿತ ಕನ್ನಡ',
    sourceHash: crypto.createHash('sha256').update(needsReview.text).digest('hex'),
    reviewStatus: 'NEEDS_REVIEW',
  });
  const beforeNeedsReview = geminiRequests;
  assert.equal(
    (await service.translateBatch({ items: [needsReview], language: 'kn' }))[needsReview.key],
    needsReview.text,
    'NEEDS_REVIEW never exposes old Kannada'
  );
  assert.equal(geminiRequests, beforeNeedsReview, 'NEEDS_REVIEW waits for an administrator draft');

  const mismatchedAuto = { key: 'test:mismatched-auto', text: 'New English source.' };
  const oldAutoSource = 'Old English source.';
  cache.set(`kn:${mismatchedAuto.key}`, {
    key: mismatchedAuto.key,
    language: 'kn',
    sourceText: oldAutoSource,
    translatedText: 'ಹಳೆಯ ಕನ್ನಡ ಅನುವಾದ',
    sourceHash: crypto.createHash('sha256').update(oldAutoSource).digest('hex'),
    reviewStatus: 'AUTO',
  });
  const beforeMismatchedAuto = geminiRequests;
  const regeneratedAuto = await service.translateBatch({ items: [mismatchedAuto], language: 'kn' });
  assert.equal(regeneratedAuto[mismatchedAuto.key], mismatchedAuto.text, 'A mismatched AUTO draft is not publicly served');
  assert.equal(
    cache.get(`kn:${mismatchedAuto.key}`).sourceHash,
    crypto.createHash('sha256').update(oldAutoSource).digest('hex'),
    'An existing AUTO draft is left unchanged pending administrator review'
  );
  assert.equal(
    cache.get(`kn:${mismatchedAuto.key}`).reviewStatus,
    'AUTO',
    'An AUTO draft remains pending review'
  );
  assert.equal(geminiRequests, beforeMismatchedAuto, 'An existing AUTO draft does not trigger regeneration');

  const outdatedReviewed = {
    key: 'test:outdated-reviewed',
    text: 'Current English source.',
  };
  const previousEnglish = 'Previously approved English source.';
  cache.set(`kn:${outdatedReviewed.key}`, {
    key: outdatedReviewed.key,
    language: 'kn',
    sourceText: previousEnglish,
    translatedText: 'ಹೊಸ ಕರಡು ಅನುವಾದ',
    reviewedText: 'ಹಿಂದಿನ ಅನುಮೋದಿತ ಕನ್ನಡ',
    sourceHash: crypto.createHash('sha256').update(previousEnglish).digest('hex'),
    reviewStatus: 'REVIEWED',
    reviewedBy: 'previous-reviewer',
  });
  const beforeOutdatedReviewed = geminiRequests;
  assert.equal(
    (await service.translateBatch({ items: [outdatedReviewed], language: 'kn' }))[outdatedReviewed.key],
    outdatedReviewed.text,
    'An outdated REVIEWED translation falls back to current English'
  );
  assert.equal(geminiRequests, beforeOutdatedReviewed + 1, 'An outdated REVIEWED entry creates a new review draft');
  assert.equal(
    cache.get(`kn:${outdatedReviewed.key}`).reviewStatus,
    'STALE',
    'The outdated approval is marked stale for administrator review'
  );
  assert.equal(
    cache.get(`kn:${outdatedReviewed.key}`).reviewedText,
    'ಹಿಂದಿನ ಅನುಮೋದಿತ ಕನ್ನಡ',
    'The previous approved translation is preserved'
  );

  const oldDomSource = { key: 'dom-source-override', text: 'Original website source.' };
  cache.set(`en:${oldDomSource.key}`, {
    key: oldDomSource.key,
    language: 'en',
    sourceText: oldDomSource.text,
    translatedText: oldDomSource.text,
    reviewedText: 'Administrator-edited English source.',
    sourceHash: crypto.createHash('sha256').update(oldDomSource.text).digest('hex'),
    reviewStatus: 'REVIEWED',
  });
  cache.set(`kn:${oldDomSource.key}`, {
    key: oldDomSource.key,
    language: 'kn',
    sourceText: 'Administrator-edited English source.',
    translatedText: 'ಹಳೆಯ ಕನ್ನಡ ಅನುವಾದ',
    sourceHash: crypto.createHash('sha256').update('Administrator-edited English source.').digest('hex'),
    reviewStatus: 'NEEDS_REVIEW',
  });
  assert.equal(
    (await service.translateBatch({ items: [oldDomSource], language: 'kn' }))[oldDomSource.key],
    'Administrator-edited English source.',
    'Kannada fallback uses the latest approved English DOM override'
  );

  const domItem = { key: 'dom-stable-sample', text: 'Original visible website label' };
  cache.set(`en:${domItem.key}`, {
    key: domItem.key,
    language: 'en',
    sourceHash: crypto.createHash('sha256').update(domItem.text).digest('hex'),
    reviewedText: 'Administrator corrected English label',
    translatedText: domItem.text,
    reviewStatus: 'REVIEWED',
  });
  const englishOverride = await service.translateBatch({ items: [domItem], language: 'en' });
  assert.equal(englishOverride[domItem.key], 'Administrator corrected English label', 'Published English DOM overrides persist through the public translation path');

  const generatedKannada = await service.generateTranslationDraft({
    text: 'A natural English sentence.', sourceLanguage: 'en', targetLanguage: 'kn',
  });
  assert.equal(generatedKannada, 'ಕನ್ನಡ draft', 'English-to-Kannada draft generation works');
  const generatedEnglish = await service.generateTranslationDraft({
    text: 'ಕನ್ನಡ ಮೂಲ ವಾಕ್ಯ.', sourceLanguage: 'kn', targetLanguage: 'en',
  });
  assert.equal(generatedEnglish, 'English draft', 'Kannada-to-English draft generation works');

  const protectedValues = [
    'admin@example.com',
    '29ABCDE1234F1Z5',
    '550e8400-e29b-41d4-a716-446655440000',
    'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature',
    '+91 9876543210',
    'HIA-2025-001',
  ];
  const requestsBeforeProtected = geminiRequests;
  for (const [index, text] of protectedValues.entries()) {
    const item = { key: `test:protected:${index}`, text };
    const result = await service.translateBatch({
      items: [item],
      language: 'kn',
    });
    assert.equal(result[item.key], text);
  }
  const protectedEdited = 'admin@example.com';
  const protectedKey = 'dom-protected-contact';
  cache.set(`kn:${protectedKey}`, {
    key: protectedKey,
    language: 'kn',
    sourceHash: crypto.createHash('sha256').update(protectedEdited).digest('hex'),
    translatedText: protectedEdited,
    reviewedText: 'ಸಂಪರ್ಕ ಇಮೇಲ್',
    reviewStatus: 'REVIEWED',
  });
  const approvedContact = await service.translateBatch({
    items: [{ key: protectedKey, text: protectedEdited }], language: 'kn',
  });
  assert.equal(approvedContact[protectedKey], 'ಸಂಪರ್ಕ ಇಮೇಲ್', 'Admin-approved content is served while protected values remain excluded from Gemini');

  const invalidProtectedKey = 'dom-protected-contact-empty-translation';
  cache.set(`kn:${invalidProtectedKey}`, {
    key: invalidProtectedKey,
    language: 'kn',
    sourceHash: crypto.createHash('sha256').update(protectedEdited).digest('hex'),
    translatedText: '',
    reviewedText: '',
    reviewStatus: 'REVIEWED',
  });
  const invalidApprovedContact = await service.translateBatch({
    items: [{ key: invalidProtectedKey, text: protectedEdited }], language: 'kn',
  });
  assert.equal(
    invalidApprovedContact[invalidProtectedKey],
    protectedEdited,
    'Invalid reviewed translations for protected text fall back to the original source'
  );
  assert.equal(geminiRequests, requestsBeforeProtected, 'Protected identifiers do not add any Gemini requests');

  console.log('Translation service: passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalGeminiKey;
});
