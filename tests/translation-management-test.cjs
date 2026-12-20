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
  sourceHash: crypto.createHash('sha256').update(originalEnglish).digest('hex'),
  reviewStatus: 'AUTO',
}];
let contentValue = JSON.stringify({ title: originalEnglish });
const audits = [];

const prisma = {
  translation: {
    async findMany({ where }) {
      return translations.filter((row) =>
        row.language === where.language && (!where.key || where.key.in.includes(row.key))
      );
    },
    async findFirst({ where }) {
      return translations.find((row) => row.id === where.id && row.language === where.language) || null;
    },
    async findUnique({ where }) {
      return translations.find((row) => row.id === where.id) || null;
    },
    async update({ where, data }) {
      const row = translations.find((item) => item.id === where.id);
      if (!row) throw new Error('Translation not found');
      Object.assign(row, data);
      return row;
    },
    async updateMany({ where, data }) {
      const matches = translations.filter((row) =>
        row.key === where.key && (!where.language || row.language === where.language)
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
    async findUnique() {
      return { key: 'home_hero', value: contentValue, title: 'Homepage Hero', section: 'HOME' };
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
  '@/backend/auth': { getCurrentUser: async () => ({ role: 'ADMIN', email: 'admin@example.test' }) },
  '@/backend/services/translationService': {
    isSupportedLanguage: (language) => language === 'en' || language === 'kn',
    async generateTranslationDraft({ sourceLanguage, targetLanguage }) {
      if (sourceLanguage === 'en' && targetLanguage === 'kn') return 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ';
      if (sourceLanguage === 'kn' && targetLanguage === 'en') return 'Welcome heading';
      throw new Error('Unexpected translation direction');
    },
  },
  'next/cache': { revalidatePath() {} },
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
  console,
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
  let response = await PATCH(request({
    action: 'generate',
    id: 'kannada-entry',
    text: originalEnglish,
    sourceLanguage: 'en',
    targetLanguage: 'kn',
  }));
  assert.equal(response.status, 200);
  assert.equal(response.body.draft, 'ಸ್ವಾಗತ ಶೀರ್ಷಿಕೆ', 'English-to-Kannada drafts are generated');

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
  }));
  assert.equal(response.status, 200);
  assert.equal(JSON.parse(contentValue).title, 'Updated English heading', 'English edits update their original CMS field');
  assert.equal(translations[0].reviewStatus, 'NEEDS_REVIEW', 'English edits flag Kannada for review without overwriting it');
  assert.equal(translations[0].translatedText, 'ಮೂಲ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ', 'Saving English preserves the independently edited Kannada value');

  response = await PATCH(request({
    id: 'kannada-entry',
    translatedText: 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ',
  }));
  assert.equal(response.status, 200);
  assert.equal(translations[0].translatedText, 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ', 'Kannada edits save independently');
  assert.equal(translations[0].reviewStatus, 'REVIEWED');

  response = await GET(new Request('http://localhost/api/translations'));
  assert.equal(response.status, 200);
  assert.equal(response.body.translations[0].sourceText, 'Updated English heading', 'English source persists when the editor reloads');
  assert.equal(response.body.translations[0].translatedText, 'ನವೀಕರಿಸಿದ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ', 'Kannada translation persists when the editor reloads');
  assert.equal(audits.length, 1, 'The English CMS source change is audited');

  console.log('Translation management: 15 checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
