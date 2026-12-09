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
  assert.equal(first[item.key], 'ಕನ್ನಡ ಅನುವಾದ');
  assert.equal(concurrent[item.key], 'ಕನ್ನಡ ಅನುವಾದ');
  assert.equal(geminiRequests, 1, 'Concurrent identical requests share Gemini work');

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
  assert.equal(updated[item.key], 'ಕನ್ನಡ ಅನುವಾದ');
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

  const protectedValues = [
    'admin@example.com',
    '29ABCDE1234F1Z5',
    '550e8400-e29b-41d4-a716-446655440000',
    'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature',
    '+91 9876543210',
    'HIA-2025-001',
  ];
  for (const [index, text] of protectedValues.entries()) {
    const item = { key: `test:protected:${index}`, text };
    const result = await service.translateBatch({
      items: [item],
      language: 'kn',
    });
    assert.equal(result[item.key], text);
  }
  assert.equal(geminiRequests, 2, 'Protected identifiers never reach Gemini');

  console.log(`Translation service: ${6 + protectedValues.length} checks passed.`);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalGeminiKey;
});
