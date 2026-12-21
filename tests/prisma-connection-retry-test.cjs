const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const clientPath = path.join(__dirname, '../backend/db/client.ts');
const compiled = ts.transpileModule(fs.readFileSync(clientPath, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  },
}).outputText;

let middleware;
let middlewareRegistrations = 0;
const delays = [];
const logs = [];
const globalState = {};

class MockPrismaClient {
  $use(nextMiddleware) {
    middleware = nextMiddleware;
    middlewareRegistrations += 1;
  }
}

function loadClientModule() {
  const clientModule = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: clientModule.exports,
    module: clientModule,
    require(specifier) {
      if (specifier === '@prisma/client') {
        return { PrismaClient: MockPrismaClient };
      }
      throw new Error(`Unexpected Prisma client dependency: ${specifier}`);
    },
    process: { env: { NODE_ENV: 'development' } },
    globalThis: globalState,
    setTimeout(callback, delay) {
      delays.push(delay);
      callback();
    },
    console: {
      warn(...args) {
        logs.push(args);
      },
      error(...args) {
        logs.push(args);
      },
    },
  });
  return clientModule.exports;
}

async function run() {
  loadClientModule();

  let attempts = 0;
  const makeP1001 = () => Object.assign(
    new Error('postgresql://db-user:secret-password@private-host/database?sslmode=require'),
    { code: 'P1001' }
  );
  const success = await middleware({ action: 'findMany', runInTransaction: false }, async () => {
    attempts += 1;
    if (attempts === 1) throw makeP1001();
    return 'connected';
  });
  assert.equal(success, 'connected');
  assert.equal(attempts, 2);
  assert.deepEqual(delays, [750]);

  attempts = 0;
  await assert.rejects(
    middleware({ action: 'count', runInTransaction: false }, async () => {
      attempts += 1;
      throw makeP1001();
    }),
    (error) => error.code === 'P1001'
  );
  assert.equal(attempts, 2);
  assert.equal(delays.length, 2);
  assert.doesNotMatch(JSON.stringify(logs), /db-user|secret-password|private-host|postgresql:\/\//);

  for (const action of ['findUnique', 'findFirst', 'aggregate', 'groupBy']) {
    attempts = 0;
    const result = await middleware({ action, runInTransaction: false }, async () => {
      attempts += 1;
      if (attempts === 1) throw makeP1001();
      return `${action}-result`;
    });
    assert.equal(result, `${action}-result`);
    assert.equal(attempts, 2, `${action} must retry exactly once`);
  }
  assert.equal(delays.length, 6);

  attempts = 0;
  await assert.rejects(
    middleware({ action: 'findMany', runInTransaction: false }, async () => {
      attempts += 1;
      throw Object.assign(new Error('connection timeout'), { code: 'P1002' });
    }),
    (error) => error.code === 'P1002'
  );
  assert.equal(attempts, 1);
  assert.equal(delays.length, 6);

  for (const action of ['create', 'update', 'delete']) {
    attempts = 0;
    await assert.rejects(
      middleware({ action, runInTransaction: false }, async () => {
        attempts += 1;
        throw makeP1001();
      }),
      (error) => error.code === 'P1001'
    );
    assert.equal(attempts, 1, `${action} must never be retried`);
  }

  for (const params of [
    { action: 'findMany', runInTransaction: true },
    { action: 'executeRaw', runInTransaction: false },
    { runInTransaction: false },
  ]) {
    attempts = 0;
    await assert.rejects(
      middleware(params, async () => {
        attempts += 1;
        throw makeP1001();
      }),
      (error) => error.code === 'P1001'
    );
    assert.equal(attempts, 1);
  }

  attempts = 0;
  await assert.rejects(
    middleware({ action: 'findMany', runInTransaction: false }, async () => {
      attempts += 1;
      throw Object.assign(new Error('authentication failure'), { code: 'P1000' });
    }),
    (error) => error.code === 'P1000'
  );
  assert.equal(attempts, 1);

  loadClientModule();
  assert.equal(middlewareRegistrations, 1);

  console.log('Prisma connection retry tests passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
