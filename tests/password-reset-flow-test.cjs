// Mocked password-reset flow tests. No network, Neon database, or real email delivery is used.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const state = {
  tokens: [],
  jobs: [],
  users: [{ id: 'user-1', email: 'member@example.test', name: 'Test Member', emailVerified: true, passwordSetupComplete: true, passwordHash: 'old-hash' }],
  failUserUpdate: false,
  failTokenUpdate: false,
};
let transactionQueue = Promise.resolve();
let tokenSequence = 0;

function clone(value) {
  return structuredClone(value);
}

function matchesToken(token, where) {
  if (where.id && typeof where.id === 'string' && token.id !== where.id) return false;
  if (where.id?.in && !where.id.in.includes(token.id)) return false;
  if (where.id && where.id.not && token.id === where.id.not) return false;
  if (where.userId && token.userId !== where.userId) return false;
  if (where.purpose && token.purpose !== where.purpose) return false;
  if (Object.hasOwn(where, 'usedAt') && token.usedAt !== where.usedAt) return false;
  if (where.tokenHash && token.tokenHash !== where.tokenHash) return false;
  if (where.expiresAt?.gt && !(token.expiresAt > where.expiresAt.gt)) return false;
  if (where.createdAt?.lt && !(token.createdAt < where.createdAt.lt)) return false;
  return true;
}

function makeTransactionClient() {
  return {
    async $queryRaw() { return []; },
    passwordResetOutbox: {
      async findFirst({ where }) {
        return state.jobs.find((job) => job.userId === where.userId && where.status.in.includes(job.status) && state.tokens.some((token) => token.id === job.tokenId && token.purpose === where.token.is.purpose && token.usedAt === null && token.expiresAt > where.token.is.expiresAt.gt)) || null;
      },
      async aggregate({ where }) {
        const rows = state.jobs.filter((job) => job.userId === where.userId);
        return { _max: { requestSequence: rows.reduce((max, job) => Math.max(max, job.requestSequence), 0) || null } };
      },
      async create({ data }) {
        const row = { id: `job-${data.tokenId}`, status: 'PENDING', attemptCount: 0, nextAttemptAt: new Date(), leaseExpiresAt: null, ...data };
        state.jobs.push(row);
        return row;
      },
      async updateMany({ where, data }) {
        const rows = state.jobs.filter((job) =>
          (!where.tokenId?.in || where.tokenId.in.includes(job.tokenId)) &&
          (!where.status?.in || where.status.in.includes(job.status))
        );
        rows.forEach((job) => Object.assign(job, data));
        return { count: rows.length };
      },
    },
    authToken: {
      async aggregate({ where }) {
        const rows = state.tokens.filter((token) => token.userId === where.userId && token.purpose === where.purpose);
        const latest = rows.reduce((current, token) => !current || token.createdAt > current ? token.createdAt : current, null);
        return { _max: { createdAt: latest } };
      },
      async create({ data }) {
        const row = { id: `token-${++tokenSequence}`, createdAt: new Date(), usedAt: null, ...data };
        state.tokens.push(row);
        return { id: row.id, createdAt: row.createdAt, expiresAt: row.expiresAt };
      },
      async findUnique({ where }) { return state.tokens.find((token) => token.id === where.id) || null; },
      async findMany({ where, select }) {
        return state.tokens.filter((token) => matchesToken(token, where)).map((token) => select ? Object.fromEntries(Object.keys(select).map((key) => [key, token[key]])) : token);
      },
      async updateMany({ where, data }) {
        if (state.failTokenUpdate) throw new Error('mock token transaction failure');
        let count = 0;
        for (const token of state.tokens) {
          if (!matchesToken(token, where)) continue;
          Object.assign(token, data);
          count++;
        }
        return { count };
      },
    },
    user: {
      async updateMany({ where, data }) {
        if (state.failUserUpdate) throw new Error('mock database update failure');
        const user = state.users.find((item) => item.id === where.id);
        if (!user || user.emailVerified !== where.emailVerified || user.passwordSetupComplete !== where.passwordSetupComplete) {
          return { count: 0 };
        }
        Object.assign(user, data);
        return { count: 1 };
      },
    },
  };
}

const prisma = {
  passwordResetOutbox: {
    async findUnique({ where }) { return state.jobs.find((job) => job.tokenId === where.tokenId) || null; },
  },
  authToken: {
    async findUnique({ where }) {
      const row = state.tokens.find((token) => token.tokenHash === where.tokenHash);
      if (!row) return null;
      return { ...row, user: state.users.find((user) => user.id === row.userId) };
    },
    async updateMany({ where, data }) {
      let count = 0;
      for (const token of state.tokens) {
        if (!matchesToken(token, where)) continue;
        Object.assign(token, data);
        count++;
      }
      return { count };
    },
  },
  user: {
    async findUnique({ where }) {
      return state.users.find((user) => user.email === where.email) || null;
    },
  },
  async $transaction(callback) {
    const previous = transactionQueue;
    let release;
    const next = new Promise((resolve) => { release = resolve; });
    transactionQueue = previous.then(() => next);
    await previous;
    const snapshot = { tokens: clone(state.tokens), jobs: clone(state.jobs), users: clone(state.users) };
    try {
      return await callback(makeTransactionClient());
    } catch (error) {
      state.tokens = snapshot.tokens;
      state.jobs = snapshot.jobs;
      state.users = snapshot.users;
      throw error;
    } finally {
      release();
    }
  },
};

function compile(relativePath, dependencies = {}, globals = {}) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const compiled = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  });
  const module = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: module.exports,
    module,
    require(specifier) {
      if (!(specifier in dependencies)) throw new Error(`Unexpected dependency ${specifier} in ${relativePath}`);
      return dependencies[specifier];
    },
    console: { error() {}, warn() {}, info() {} },
    process,
    Buffer,
    AbortSignal,
    URL,
    Date,
    Math,
    JSON,
    Promise,
    Number,
    String,
    RegExp,
    Boolean,
    Object,
    Array,
    Error,
    Map,
    ...globals,
  });
  return module.exports;
}

const sharedPolicy = compile('lib/shared/passwordPolicy.ts');
const policy = sharedPolicy.getPasswordRequirements;
let emailFetch = async () => ({ ok: true, status: 200 });
const validPassword = 'Abcdef1!xy';
const outboxCrypto = compile('backend/services/passwordResetOutboxCrypto.ts', { 'server-only': {}, crypto });
process.env.PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
const authService = compile('backend/services/authEmailService.ts', {
  'server-only': {},
  crypto,
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/services/mailer': { sendGmail: async () => {} },
  '@/backend/services/passwordResetOutboxCrypto': outboxCrypto,
}, { fetch: (...args) => emailFetch(...args) });

const nextServer = { NextResponse: { json(body, init = {}) { return { body, status: init.status || 200 }; } } };
const authRateLimit = { authRateLimit: async () => null };
const resetRoute = compile('src/app/api/auth/reset-password/route.ts', {
  'next/server': nextServer,
  bcryptjs: { hash: async (password) => `hashed:${password}` },
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/services/authEmailService': { findAuthToken: authService.findAuthToken },
  '@/backend/services/authRateLimit': authRateLimit,
  '@/lib/shared/passwordPolicy': sharedPolicy,
});
const validateRoute = compile('src/app/api/auth/reset-password/validate/route.ts', {
  'next/server': nextServer,
  '@/backend/services/authEmailService': { findAuthToken: authService.findAuthToken },
  '@/backend/services/authRateLimit': authRateLimit,
});

function tokenRecord(rawToken, overrides = {}) {
  return {
    id: `seed-${++tokenSequence}`,
    userId: 'user-1',
    purpose: 'PASSWORD_RESET',
    tokenHash: crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex'),
    expiresAt: new Date(Date.now() + 60_000),
    usedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function post(body) {
  return new Request('http://localhost/api/auth/reset-password', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
}

async function run() {
  const rules = policy(validPassword);
  assert.equal(validPassword.length, 10);
  assert.equal(sharedPolicy.isStrongPassword(validPassword), true, '10-character compliant password passes');
  assert.equal(sharedPolicy.isStrongPassword('Abcd1!xy'), false, 'password shorter than 10 characters fails');
  assert.equal(sharedPolicy.isStrongPassword('abcdef1!xy'), false, 'missing uppercase fails');
  assert.equal(sharedPolicy.isStrongPassword('ABCDEF1!XY'), false, 'missing lowercase fails');
  assert.equal(sharedPolicy.isStrongPassword('Abcdef!xyz'), false, 'missing number fails');
  assert.equal(sharedPolicy.isStrongPassword('Abcdef1234'), false, 'missing special character fails');
  assert.equal(rules.every((rule) => rule.met), true, 'strength indicator requirements match the backend policy');

  const originalEnv = { ...process.env };
  const originalFetch = emailFetch;
  process.env.EMAIL_PROVIDER = 'resend';
  process.env.EMAIL_API_KEY = 'test-only-key';
  process.env.EMAIL_FROM = 'no-reply@example.test';
  process.env.NEXT_PUBLIC_SITE_URL = 'https://hia.example.test';
  let emailPayloads = [];
  emailFetch = async (_url, init) => {
    emailPayloads.push(JSON.parse(init.body));
    return { ok: true, status: 200 };
  };
  try {
    const oldRaw = 'previously-delivered-reset-token';
    state.tokens.push(tokenRecord(oldRaw));
    const oldTokenId = state.tokens.at(-1).id;
    process.env.PASSWORD_RESET_TTL_MINUTES = '31';
    await assert.rejects(() => authService.sendPasswordResetEmail(state.users[0]), /must be 30/);
    process.env.PASSWORD_RESET_TTL_MINUTES = '30';
    const queued = await authService.sendPasswordResetEmail(state.users[0]);
    assert.equal(emailPayloads.length, 0, 'reset requests enqueue durable work instead of sending from the request');
    assert.equal(queued.status, 'PENDING');
    assert.ok(state.tokens.find((item) => item.id === oldTokenId).usedAt === null, 'enqueueing preserves the previously delivered link');
    const queuedToken = state.tokens.find((item) => item.id === queued.tokenId);
    assert.ok(queuedToken.expiresAt.getTime() - Date.now() <= 30 * 60_000, 'new outbox token keeps the 30-minute expiry ceiling');
    assert.notEqual(queuedToken.tokenHash, outboxCrypto.decryptPasswordResetPayload(queued.encryptedPayload).token, 'raw token is encrypted in the outbox and hashed in AuthToken');
    assert.equal(await authService.findAuthToken(outboxCrypto.decryptPasswordResetPayload(queued.encryptedPayload).token, 'PASSWORD_RESET'), null, 'pending tokens stay invalid until worker activation');
    let deliveryRequest;
    emailFetch = async (url, init) => { deliveryRequest = { url, init }; return { ok: true, status: 200 }; };
    const deliveryParams = {
      ...outboxCrypto.decryptPasswordResetPayload(queued.encryptedPayload),
      idempotencyKey: queued.idempotencyKey,
    };
    await authService.sendPasswordResetDeliveryEmail(deliveryParams);
    const firstDeliveryBody = deliveryRequest.init.body;
    process.env.NEXT_PUBLIC_SITE_URL = 'https://changed.example.test';
    process.env.EMAIL_FROM = 'changed@example.test';
    await authService.sendPasswordResetDeliveryEmail(deliveryParams);
    assert.equal(deliveryRequest.init.headers['Idempotency-Key'], queued.idempotencyKey, 'provider receives the stable outbox idempotency key');
    assert.match(deliveryRequest.init.body, /auth\/reset-password\?token=/, 'the encrypted payload preserves the complete reset URL');
    assert.equal(deliveryRequest.init.body, firstDeliveryBody, 'same-token retries keep an identical provider request payload');
    assert.ok(deliveryRequest.init.body.includes('no-reply@example.test'), 'the stored sender is used instead of changed environment sender');

    const linkRaw = 'previously-delivered-reset-token';
    const mostRecent = state.tokens.find((item) => item.id === oldTokenId);

    let validation = await validateRoute.POST(new Request('http://localhost/api/auth/reset-password/validate', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: linkRaw }),
    }));
    assert.equal(validation.body.valid, true, 'opening a valid reset page validates the token');
    validation = await validateRoute.POST(new Request('http://localhost/api/auth/reset-password/validate', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: linkRaw }),
    }));
    assert.equal(validation.body.valid, true, 'refreshing the page does not consume the token');
    assert.equal(mostRecent.usedAt, null, 'read-only validation leaves the token unused');

    let result = await resetRoute.POST(post({ token: 'unknown-token', password: validPassword }));
    assert.equal(result.status, 400, 'unknown token is rejected');
    const expiredRaw = 'expired-token';
    state.tokens.push(tokenRecord(expiredRaw, { expiresAt: new Date(Date.now() - 1000) }));
    result = await resetRoute.POST(post({ token: expiredRaw, password: validPassword }));
    assert.equal(result.status, 400, 'expired token is rejected');

    const priorPasswordHash = state.users[0].passwordHash;
    result = await resetRoute.POST(post({ token: linkRaw, password: validPassword }));
    assert.equal(result.status, 200, 'valid reset changes the password successfully');
    assert.equal(state.users[0].passwordHash, `hashed:${validPassword}`, 'new password hash persists in the mocked transaction');
    assert.ok(mostRecent.usedAt, 'successful password change consumes the token');
    assert.notEqual(state.users[0].passwordHash, priorPasswordHash);
    result = await resetRoute.POST(post({ token: linkRaw, password: validPassword }));
    assert.equal(result.status, 400, 'successfully consumed token cannot be reused');

    const hashFailureRaw = 'hash-failure-token';
    const hashFailureRecord = tokenRecord(hashFailureRaw);
    state.tokens.push(hashFailureRecord);
    const failingResetRoute = compile('src/app/api/auth/reset-password/route.ts', {
      'next/server': nextServer,
      bcryptjs: { hash: async () => { throw new Error('mock hash failure'); } },
      '@/backend/db': { __esModule: true, default: prisma },
      '@/backend/services/authEmailService': { findAuthToken: authService.findAuthToken },
      '@/backend/services/authRateLimit': authRateLimit,
      '@/lib/shared/passwordPolicy': sharedPolicy,
    });
    result = await failingResetRoute.POST(post({ token: hashFailureRaw, password: validPassword }));
    assert.equal(result.status, 500);
    assert.equal(hashFailureRecord.usedAt, null, 'hash failure does not consume a valid token');

    const dbFailureRaw = 'database-failure-token';
    const dbFailureRecord = tokenRecord(dbFailureRaw);
    state.tokens.push(dbFailureRecord);
    const passwordBeforeDbFailure = state.users[0].passwordHash;
    state.failUserUpdate = true;
    result = await resetRoute.POST(post({ token: dbFailureRaw, password: validPassword }));
    state.failUserUpdate = false;
    assert.equal(result.status, 500, 'database failure returns a safe reset error');
    assert.equal(dbFailureRecord.usedAt, null, 'database failure rolls back token consumption');
    assert.equal(state.users[0].passwordHash, passwordBeforeDbFailure, 'database failure leaves password unchanged');

    const concurrentRaw = 'concurrent-reset-token';
    const concurrentRecord = tokenRecord(concurrentRaw);
    state.tokens.push(concurrentRecord);
    const concurrentResults = await Promise.all([
      resetRoute.POST(post({ token: concurrentRaw, password: 'NextPass1!xy' })),
      resetRoute.POST(post({ token: concurrentRaw, password: 'AnotherPass2!z' })),
    ]);
    assert.deepEqual(concurrentResults.map((response) => response.status).sort(), [200, 400], 'only one of two concurrent reset attempts succeeds');

    for (const route of [
      'src/app/api/auth/password-setup/route.ts',
      'src/app/api/auth/change-password/route.ts',
    ]) {
      assert.match(fs.readFileSync(path.join(root, route), 'utf8'), /getPasswordPolicyError/);
    }
    assert.match(fs.readFileSync(path.join(root, 'frontend/components/auth/PasswordTokenForm.tsx'), 'utf8'), /Passwords do not match\./);
    assert.match(fs.readFileSync(path.join(root, 'src/app/(dashboard)/auth/page.tsx'), 'utf8'), /disabled=\{forgotSubmitting\}/);
    assert.match(fs.readFileSync(path.join(root, 'src/app/(dashboard)/auth/reset-password/page.tsx'), 'utf8'), /validateEndpoint=/);
    console.log('password-reset-flow-test: mocked reset scenarios passed; no real DB or email used');
  } finally {
    emailFetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
    for (const [key, value] of Object.entries(originalEnv)) process.env[key] = value;
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
