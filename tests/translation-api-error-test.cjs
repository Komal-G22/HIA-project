const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const routePath = path.join(__dirname, '../src/app/api/translate/route.ts');
const source = fs.readFileSync(routePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  },
}).outputText;

let translationError;
const logEntries = [];
const dependencies = {
  'next/server': {
    NextResponse: {
      json(body, init = {}) {
        return { body, status: init.status || 200 };
      },
    },
  },
  '@/backend/services/translationService': {
    async translateBatch() {
      if (translationError) throw translationError;
      return { title: 'ಕನ್ನಡ ಶೀರ್ಷಿಕೆ' };
    },
    isSupportedLanguage(language) {
      return language === 'en' || language === 'kn';
    },
  },
  '@/backend/services/rateLimiter': {
    async checkDistributedRateLimit() {
      return { allowed: true, count: 1 };
    },
    getTrustedClientIp() {
      return 'test-client';
    },
  },
  '@/lib/shared/translationPrivacy': {
    shouldSkipTranslation() {
      return false;
    },
  },
};
const routeModule = { exports: {} };

vm.runInNewContext(compiled, {
  exports: routeModule.exports,
  module: routeModule,
  require(specifier) {
    if (!(specifier in dependencies)) {
      throw new Error(`Unexpected translation API dependency: ${specifier}`);
    }
    return dependencies[specifier];
  },
  console: {
    error(...args) {
      logEntries.push(args);
    },
  },
});

function makeRequest() {
  return {
    headers: new Headers(),
    async json() {
      return {
        items: [{ key: 'title', text: 'Title' }],
        language: 'kn',
      };
    },
  };
}

async function run() {
  const success = await routeModule.exports.POST(makeRequest());
  assert.equal(success.status, 200);
  assert.equal(success.body.success, true);

  const sensitiveMessage = 'Database connection failed for private-host with secret-value';
  translationError = Object.assign(new Error(sensitiveMessage), {
    name: 'PrismaClientInitializationError',
    errorCode: 'P1001',
  });
  const databaseFailure = await routeModule.exports.POST(makeRequest());
  assert.equal(databaseFailure.status, 503);
  assert.equal(databaseFailure.body.code, 'DATABASE_UNAVAILABLE');
  assert.match(databaseFailure.body.error, /database cannot be reached/);
  assert.doesNotMatch(JSON.stringify(logEntries), /private-host|secret-value/);

  translationError = new Error('Translation provider failed');
  const otherFailure = await routeModule.exports.POST(makeRequest());
  assert.equal(otherFailure.status, 500);
  assert.equal(otherFailure.body.code, 'TRANSLATION_FAILED');

  console.log('Translation API error handling tests passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
