const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const state = { tokens: [], jobs: [], users: [{ id: 'user-1', email: 'member@example.test', name: 'Member', emailVerified: true, passwordSetupComplete: true, passwordHash: 'old-hash' }], failActivationOnce: false };
let transactionQueue = Promise.resolve();
let tokenSequence = 0;
let delivery = async () => {};
let deliveryFetch = async () => ({ ok: true, status: 200 });
const providerRequests = [];
const clone = (value) => structuredClone(value);

function matches(where, value, kind) {
  if (!where) return true;
  for (const [key, expected] of Object.entries(where)) {
    if (key === 'AND') { if (!expected.every((item) => matches(item, value, kind))) return false; continue; }
    if (key === 'OR') { if (!expected.some((item) => matches(item, value, kind))) return false; continue; }
    if (key === 'token' && expected?.is) {
      const token = state.tokens.find((item) => item.id === value.tokenId);
      if (!token || !matches(expected.is, token, 'token')) return false;
      continue;
    }
    const actual = value[key];
    if (key === 'id' && expected && typeof expected === 'object') {
      if (expected.not && actual === expected.not) return false;
      if (expected.in && !expected.in.includes(actual)) return false;
      continue;
    }
    if ((key === 'tokenId' || key === 'userId') && expected && typeof expected === 'object' && expected.in) {
      if (!expected.in.includes(actual)) return false;
      continue;
    }
    if (key === 'status' && expected && typeof expected === 'object' && expected.in) {
      if (!expected.in.includes(actual)) return false;
      continue;
    }
    if (key === 'requestSequence' && expected && typeof expected === 'object') {
      if (expected.gt !== undefined && !(actual > expected.gt)) return false;
      continue;
    }
    if (key === 'leaseExpiresAt' && expected && typeof expected === 'object') {
      if (expected.gt !== undefined && !(actual > expected.gt)) return false;
      continue;
    }
    if (key === 'expiresAt' && expected && typeof expected === 'object') {
      if (expected.lte && !(actual <= expected.lte)) return false;
      if (expected.gt && !(actual > expected.gt)) return false;
      continue;
    }
    if (key === 'id' && expected && typeof expected === 'object' && expected.not && actual === expected.not) return false;
    else if (key === 'id' && expected && typeof expected === 'object' && expected.in && !expected.in.includes(actual)) return false;
    else if (key === 'tokenId' && expected && typeof expected === 'object' && expected.in && !expected.in.includes(actual)) return false;
    else if (key === 'usedAt' && expected === null && actual !== null) return false;
    else if (key === 'createdAt' || key === 'updatedAt') continue;
    else if (actual !== expected) return false;
  }
  return true;
}

function client() {
  const authToken = {
    async create({ data }) {
      const row = { id: `token-${++tokenSequence}`, createdAt: new Date(), usedAt: null, ...data };
      state.tokens.push(row);
      return row;
    },
    async findUnique({ where, include }) {
      const row = state.tokens.find((item) => matches(where, item, 'token'));
      if (!row) return null;
      return { ...row, ...(include?.user ? { user: state.users.find((item) => item.id === row.userId) } : {}) };
    },
    async findMany({ where, select } = {}) {
      return state.tokens.filter((item) => matches(where, item, 'token')).map((item) => select ? Object.fromEntries(Object.keys(select).map((key) => [key, item[key]])) : item);
    },
    async updateMany({ where, data }) {
      const rows = state.tokens.filter((item) => matches(where, item, 'token'));
      rows.forEach((item) => Object.assign(item, data));
      return { count: rows.length };
    },
  };
  const passwordResetOutbox = {
    async aggregate({ where }) {
      const rows = state.jobs.filter((item) => matches(where, item, 'job'));
      return { _max: { requestSequence: rows.reduce((max, item) => Math.max(max, item.requestSequence), 0) || null } };
    },
    async create({ data }) {
      const row = { id: `job-${data.tokenId}`, createdAt: new Date(), updatedAt: new Date(), status: 'PENDING', attemptCount: 0, nextAttemptAt: new Date(), leaseExpiresAt: null, leaseToken: null, providerAcceptedAt: null, lastErrorCode: null, ...data };
      state.jobs.push(row);
      return row;
    },
    async findFirst({ where, select }) {
      const row = state.jobs.find((item) => matches(where, item, 'job')) || null;
      return row && select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : row;
    },
    async findUnique({ where, select }) {
      const row = state.jobs.find((item) => matches(where, item, 'job')) || null;
      return row && select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : row;
    },
    async update({ where, data, select }) {
      const row = state.jobs.find((item) => matches(where, item, 'job'));
      if (!row) throw new Error('mock outbox row missing');
      if (state.failActivationOnce && data.status === 'ACTIVE') { state.failActivationOnce = false; throw new Error('mock activation commit failure'); }
      for (const [key, value] of Object.entries(data)) row[key] = value && typeof value === 'object' && 'increment' in value ? row[key] + value.increment : value;
      row.updatedAt = new Date();
      return select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : row;
    },
    async updateMany({ where, data }) {
      const rows = state.jobs.filter((item) => matches(where, item, 'job'));
      rows.forEach((item) => Object.assign(item, data));
      return { count: rows.length };
    },
  };
  return {
    async $queryRaw(strings, ...values) {
      const sql = strings.join('?');
      if (!sql.includes('FROM "PasswordResetOutbox"')) return [];
      const now = new Date();
      if (sql.includes('SELECT o."id", o."tokenId"')) {
        return state.jobs.filter((job) =>
          job.userId === values[0] &&
          ['PENDING', 'UNCERTAIN', 'PROCESSING'].includes(job.status) &&
          (!job.leaseExpiresAt || job.leaseExpiresAt <= now) &&
          state.tokens.some((token) => token.id === job.tokenId && (token.usedAt || token.expiresAt <= now))
        ).map((job) => ({ id: job.id, tokenId: job.tokenId, usedAt: state.tokens.find((token) => token.id === job.tokenId).usedAt }));
      }
      if (sql.includes('SELECT o."userId"')) {
        const account = state.jobs.find((job) =>
          ['PENDING', 'UNCERTAIN', 'PROCESSING'].includes(job.status) &&
          (!job.leaseExpiresAt || job.leaseExpiresAt <= now) &&
          (job.nextAttemptAt <= now || state.tokens.some((token) => token.id === job.tokenId && (token.usedAt || token.expiresAt <= now))) &&
          !state.jobs.some((other) => other.userId === job.userId && other.id !== job.id && other.status === 'PROCESSING' && other.leaseExpiresAt > now)
        );
        return account ? [{ userId: account.userId }] : [];
      }
      const eligible = state.jobs.filter((job) =>
        job.userId === values[0] &&
        ['PENDING', 'UNCERTAIN', 'PROCESSING'].includes(job.status) &&
        job.nextAttemptAt <= now && (!job.leaseExpiresAt || job.leaseExpiresAt <= now) &&
        state.tokens.some((token) => token.id === job.tokenId && !token.usedAt && token.expiresAt > now)
      ).sort((a, b) => a.createdAt - b.createdAt || a.requestSequence - b.requestSequence);
      const job = eligible.find((candidate) => !state.jobs.some((other) =>
        other.userId === candidate.userId && other.id !== candidate.id &&
        other.status === 'PROCESSING' && other.leaseExpiresAt > now
      ));
      return job ? [{ id: job.id, userId: job.userId, tokenId: job.tokenId, requestSequence: job.requestSequence }] : [];
    },
    authToken,
    passwordResetOutbox,
    user: {
      async updateMany({ where, data }) {
        const user = state.users.find((item) => item.id === where.id);
        if (!user) return { count: 0 };
        Object.assign(user, data);
        return { count: 1 };
      },
    },
  };
}

const prisma = {
  ...client(),
  async $transaction(callback) {
    const previous = transactionQueue;
    let release;
    transactionQueue = previous.then(() => new Promise((resolve) => { release = resolve; }));
    await previous;
    const snapshot = clone({ tokens: state.tokens, jobs: state.jobs, users: state.users });
    try { return await callback(client()); }
    catch (error) { state.tokens = snapshot.tokens; state.jobs = snapshot.jobs; state.users = snapshot.users; throw error; }
    finally { release(); }
  },
};

function compile(file, dependencies = {}, globals = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const output = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true });
  const module = { exports: {} };
  vm.runInNewContext(output, {
    module, exports: module.exports, process, Buffer, URL, Date, Math, JSON, Promise, AbortSignal,
    Number, String, RegExp, Boolean, Object, Array, Error, Map, Set, ...globals,
    require(name) { if (!(name in dependencies)) throw new Error(`Unexpected dependency ${name} in ${file}`); return dependencies[name]; },
  });
  return module.exports;
}

const key = crypto.randomBytes(32).toString('hex');
process.env.PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY = key;
process.env.PASSWORD_RESET_TTL_MINUTES = '30';
process.env.EMAIL_PROVIDER = 'resend';
process.env.EMAIL_FROM = 'noreply@example.test';
process.env.EMAIL_FROM_NAME = 'HIA Test';
process.env.EMAIL_API_KEY = 'test-only-key';
process.env.NEXT_PUBLIC_SITE_URL = 'https://hia.example.test';
const cryptoService = compile('backend/services/passwordResetOutboxCrypto.ts', { 'server-only': {}, crypto });
function deliveryPayload(token, email = 'member@example.test', expiresAt = new Date(Date.now() + 30 * 60_000)) {
  const resetUrl = `https://hia.example.test/auth/reset-password?token=${encodeURIComponent(token)}`;
  return {
    provider: 'resend', token, resetUrl, email, name: 'Member', expiresAt: expiresAt.toISOString(),
    from: 'HIA <noreply@example.test>', subject: 'Reset your HIA portal password',
    html: `<a href="${resetUrl}">Reset</a>`, text: `Reset: ${resetUrl}`,
  };
}
const encryptedSample = cryptoService.encryptPasswordResetPayload(deliveryPayload('secret-token', 'm@example.test', new Date(Date.now() + 60_000)));
assert.equal(encryptedSample.includes('secret-token'), false, 'outbox ciphertext never contains the raw reset token');
assert.equal(cryptoService.decryptPasswordResetPayload(encryptedSample).token, 'secret-token');
assert.throws(() => cryptoService.decryptPasswordResetPayload(`${encryptedSample.slice(0, -2)}00`), 'tampered encrypted payload is rejected');
process.env.PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY = 'bad-key';
assert.throws(() => cryptoService.encryptPasswordResetPayload({ token: 'x', email: 'x', name: 'x', expiresAt: new Date().toISOString() }), /64 hexadecimal/);
process.env.PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY = key;

const auth = compile('backend/services/authEmailService.ts', {
  'server-only': {}, crypto,
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/services/mailer': { sendGmail: async () => {} },
  '@/backend/services/passwordResetOutboxCrypto': cryptoService,
}, { fetch: async (...args) => { providerRequests.push(args); return deliveryFetch(...args); } });
const outbox = compile('backend/services/passwordResetOutbox.ts', {
  'server-only': {}, crypto,
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/services/authEmailService': { sendPasswordResetDeliveryEmail: async (params) => delivery(params) },
  '@/backend/services/passwordResetOutboxCrypto': cryptoService,
});
const resetRoute = compile('src/app/api/auth/reset-password/route.ts', {
  'next/server': { NextResponse: { json(body, init = {}) { return { body, status: init.status || 200 }; } } },
  bcryptjs: { hash: async (value) => `hashed:${value}` },
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/services/authEmailService': { findAuthToken: auth.findAuthToken },
  '@/backend/services/authRateLimit': { authRateLimit: async () => null },
  '@/lib/shared/passwordPolicy': { getPasswordPolicyError: () => null },
});
const internalRoute = compile('src/app/api/internal/password-reset-outbox/route.ts', {
  crypto,
  'next/server': { NextResponse: { json(body, init = {}) { return { body, status: init.status || 200 }; } } },
  '@/backend/services/passwordResetOutbox': { processNextPasswordResetOutboxItem: async () => ({ processed: false }) },
});
process.env.PASSWORD_RESET_DISPATCHER_SECRET = crypto.randomBytes(32).toString('hex');

function seedLegacy(rawToken) {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  state.tokens.push({ id: `legacy-${++tokenSequence}`, userId: 'user-1', purpose: 'PASSWORD_RESET', tokenHash, expiresAt: new Date(Date.now() + 30 * 60_000), usedAt: null, createdAt: new Date(Date.now() - 1000) });
  return state.tokens.at(-1);
}

async function queueOne() {
  const job = await auth.sendPasswordResetEmail(state.users[0]);
  return state.jobs.find((item) => item.id === job.id);
}

async function run() {
  let response = await internalRoute.POST(new Request('http://localhost/api/internal/password-reset-outbox', { method: 'POST' }));
  assert.equal(response.status, 401, 'dispatcher endpoint rejects missing credentials');
  response = await internalRoute.POST(new Request('http://localhost/api/internal/password-reset-outbox', {
    method: 'POST', headers: { authorization: `Bearer ${process.env.PASSWORD_RESET_DISPATCHER_SECRET}` },
  }));
  assert.equal(response.status, 200, 'dispatcher endpoint accepts the configured secret');

  const legacy = seedLegacy('legacy-link');
  assert.ok(await auth.findAuthToken('legacy-link', 'PASSWORD_RESET'), 'legacy tokens without outbox rows remain valid');

  const concurrent = await Promise.all([queueOne(), queueOne()]);
  assert.equal(concurrent[0].id, concurrent[1].id, 'simultaneous reset requests coalesce onto one pending delivery');
  assert.equal(state.jobs.length, 1, 'coalesced requests do not create competing links');
  assert.equal(concurrent[0].status, 'PENDING');
  assert.equal(legacy.usedAt, null, 'enqueueing reset requests does not invalidate the previous link');

  const queuedPayload = cryptoService.decryptPasswordResetPayload(concurrent[0].encryptedPayload);
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const originalSender = process.env.EMAIL_FROM;
  await auth.sendPasswordResetDeliveryEmail({ ...queuedPayload, idempotencyKey: concurrent[0].idempotencyKey });
  const firstProviderBody = providerRequests.at(-1)[1].body;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://changed.example.test';
  process.env.EMAIL_FROM = 'changed@example.test';
  await auth.sendPasswordResetDeliveryEmail({ ...queuedPayload, idempotencyKey: concurrent[0].idempotencyKey });
  const retriedProviderBody = providerRequests.at(-1)[1].body;
  assert.equal(retriedProviderBody, firstProviderBody, 'site URL and sender environment changes do not alter the persisted provider payload');
  assert.equal(JSON.parse(retriedProviderBody).from, 'HIA Test <noreply@example.test>');
  assert.ok(JSON.parse(retriedProviderBody).text.includes(queuedPayload.resetUrl), 'retry preserves the original complete reset URL');
  assert.equal(providerRequests.at(-1)[1].headers['Idempotency-Key'], concurrent[0].idempotencyKey);
  process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  process.env.EMAIL_FROM = originalSender;

  // Simulate a newer request inserted by a competing application instance before
  // the outbox coalescing safeguard was deployed; stale sequence 1 must not send.
  const rawNewerToken = crypto.randomBytes(32).toString('hex');
  const newerToken = {
    id: `token-${++tokenSequence}`, userId: state.users[0].id, purpose: 'PASSWORD_RESET',
    tokenHash: crypto.createHash('sha256').update(rawNewerToken).digest('hex'),
    createdAt: new Date(), expiresAt: new Date(Date.now() + 30 * 60_000), usedAt: null,
  };
  state.tokens.push(newerToken);
  const newerPayload = cryptoService.encryptPasswordResetPayload(deliveryPayload(rawNewerToken, state.users[0].email, newerToken.expiresAt));
  const injectedNewerJob = await prisma.passwordResetOutbox.create({ data: { userId: state.users[0].id, tokenId: newerToken.id, requestSequence: 2, status: 'PENDING', encryptedPayload: newerPayload, idempotencyKey: 'injected-newer-request' } });
  const newestPayload = injectedNewerJob.encryptedPayload;

  let sent = [];
  delivery = async (params) => { sent.push(params); };
  const stale = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(stale.processed, false, 'an older queued job is rejected as stale before sending');
  assert.equal(state.jobs.find((job) => job.id === concurrent[0].id).status, 'SUPERSEDED');
  assert.equal(sent.length, 0);

  const success = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(success.outcome, 'active', 'latest successfully accepted request becomes active');
  assert.equal(sent.length, 1);
  assert.ok(legacy.usedAt, 'successful activation invalidates the prior legacy link atomically');
  const activeJob = state.jobs.find((job) => job.status === 'ACTIVE');
  const activeToken = state.tokens.find((token) => token.id === activeJob.tokenId);
  const decrypted = cryptoService.decryptPasswordResetPayload(newestPayload);
  assert.equal(sent[0].token, decrypted.token, 'dispatcher sends the same token stored encrypted for retries');
  assert.equal(sent[0].idempotencyKey, activeJob.idempotencyKey);
  assert.equal(activeToken.expiresAt.getTime() - activeToken.createdAt.getTime() <= 30 * 60_000, true, 'reset token expires within 30 minutes');
  assert.ok(await auth.findAuthToken(decrypted.token, 'PASSWORD_RESET'), 'activated outbox token validates');

  const previousActive = activeToken;
  await queueOne();
  const failedJob = state.jobs.at(-1);
  delivery = async () => { const timeout = new Error('provider timeout'); timeout.name = 'TimeoutError'; throw timeout; };
  await outbox.processNextPasswordResetOutboxItem();
  assert.equal(failedJob.status, 'UNCERTAIN', 'provider timeout is retried as an uncertain outcome');
  assert.equal(previousActive.usedAt, null, 'uncertain delivery preserves the prior valid link');
  assert.ok(await auth.findAuthToken(decrypted.token, 'PASSWORD_RESET'), 'the prior reset link remains usable after delivery failure');
  const retryToken = cryptoService.decryptPasswordResetPayload(failedJob.encryptedPayload).token;
  assert.equal(await auth.findAuthToken(retryToken, 'PASSWORD_RESET'), null, 'pending token remains invalid until activation');
  failedJob.nextAttemptAt = new Date(Date.now() - 1);
  delivery = async (params) => { sent.push(params); };
  const retried = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(retried.outcome, 'active');
  assert.equal(sent.at(-1).token, retryToken, 'uncertain retry reuses the same token');
  assert.ok(previousActive.usedAt, 'successful retry activates the replacement and then invalidates the old token');

  const activationRetryJob = await queueOne();
  const sentBeforeActivationRetry = sent.length;
  state.failActivationOnce = true;
  delivery = async (params) => { sent.push(params); };
  await outbox.processNextPasswordResetOutboxItem();
  let currentActivationJob = state.jobs.find((job) => job.id === activationRetryJob.id);
  assert.ok(currentActivationJob.providerAcceptedAt, 'provider acceptance is persisted before activation');
  assert.equal(currentActivationJob.status, 'UNCERTAIN', 'failed activation is safely retryable');
  const sentAfterFirstActivationFailure = sent.length;
  assert.equal(sentAfterFirstActivationFailure, sentBeforeActivationRetry + 1);
  currentActivationJob.nextAttemptAt = new Date(Date.now() - 1);
  const activationRetry = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(activationRetry.outcome, 'active');
  assert.equal(sent.length, sentAfterFirstActivationFailure, 'persisted provider acceptance allows activation retry without another email');

  const oldJob = await queueOne();
  let releaseFirst;
  let firstStarted;
  const started = new Promise((resolve) => { firstStarted = resolve; });
  const blocked = new Promise((resolve) => { releaseFirst = resolve; });
  delivery = async () => { firstStarted(); await blocked; };
  const oldWorker = outbox.processNextPasswordResetOutboxItem();
  await started;
  const newJob = await queueOne();
  assert.equal(newJob.id, oldJob.id, 'a reset request during delivery coalesces with the in-flight link');
  const secondWorker = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(secondWorker.processed, false, 'another worker cannot concurrently process the same user');
  releaseFirst();
  const oldResult = await oldWorker;
  assert.equal(oldResult.outcome, 'active', 'the coalesced in-flight link remains current and activates');
  assert.equal(state.jobs.find((job) => job.id === oldJob.id).status, 'ACTIVE');

  const fencedJob = await queueOne();
  let releaseStaleWorker;
  let staleWorkerStarted;
  const staleStarted = new Promise((resolve) => { staleWorkerStarted = resolve; });
  const staleBlocked = new Promise((resolve) => { releaseStaleWorker = resolve; });
  let leaseDeliveryCount = 0;
  delivery = async () => {
    leaseDeliveryCount++;
    if (leaseDeliveryCount === 1) { staleWorkerStarted(); await staleBlocked; }
  };
  const workerA = outbox.processNextPasswordResetOutboxItem();
  await staleStarted;
  const workerALease = fencedJob.leaseToken;
  fencedJob.leaseExpiresAt = new Date(Date.now() - 1);
  const workerB = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(workerB.outcome, 'active', 'Worker B reclaims and completes after Worker A lease expiry');
  assert.notEqual(fencedJob.leaseToken, workerALease, 'each claim receives a distinct lease token');
  const acceptedAtByB = fencedJob.providerAcceptedAt;
  releaseStaleWorker();
  const workerAResult = await workerA;
  assert.equal(workerAResult.outcome, 'stale-lease', 'Worker A is rejected after Worker B takes ownership');
  assert.equal(fencedJob.status, 'ACTIVE', 'stale Worker A cannot change Worker B completion');
  assert.equal(fencedJob.providerAcceptedAt.getTime(), acceptedAtByB.getTime(), 'stale Worker A cannot replace provider acceptance state');

  const crashJob = await queueOne();
  crashJob.status = 'PROCESSING';
  crashJob.attemptCount = 1;
  crashJob.leaseExpiresAt = new Date(Date.now() - 1);
  delivery = async (params) => { sent.push(params); };
  const recovered = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(recovered.outcome, 'active', 'expired worker lease recovers a crashed job');
  assert.equal(crashJob.attemptCount, 2, 'recovery records the retry attempt');

  const olderResetLink = seedLegacy('older-valid-reset-link');
  const firstRequest = await queueOne();
  const replacementRequest = await queueOne();
  assert.equal(firstRequest.id, replacementRequest.id, 'two reset requests leave one pending replacement delivery');
  const resetResponse = await resetRoute.POST(new Request('http://localhost/api/auth/reset-password', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: 'older-valid-reset-link', password: 'NewStrongPassword1!' }),
  }));
  assert.equal(resetResponse.status, 200, 'the older valid legacy link can still reset the password');
  assert.ok(olderResetLink.usedAt, 'successful legacy reset consumes the older token');
  assert.equal(replacementRequest.status, 'SUPERSEDED', 'password reset atomically cancels the replacement outbox job');
  assert.equal(replacementRequest.encryptedPayload, null, 'cancelled replacement payload is cleared');

  const staleUsedToken = seedLegacy('already-used-stale-token');
  staleUsedToken.usedAt = new Date();
  const staleUsedJob = await prisma.passwordResetOutbox.create({ data: {
    userId: state.users[0].id,
    tokenId: staleUsedToken.id,
    requestSequence: 100,
    status: 'PENDING',
    encryptedPayload: cryptoService.encryptPasswordResetPayload(deliveryPayload('already-used-stale-token')),
    idempotencyKey: 'stale-used-token-job',
  } });

  const secondUser = { id: 'user-2', email: 'second@example.test', name: 'Second Member', emailVerified: true, passwordSetupComplete: true, passwordHash: 'old-hash' };
  state.users.push(secondUser);
  const newerUserJob = await auth.sendPasswordResetEmail(secondUser);
  delivery = async (params) => { sent.push(params); };
  const staleCleanup = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(staleCleanup.processed, false, 'cleanup retires invalid tokens without attempting email');
  assert.equal(staleUsedJob.status, 'SUPERSEDED', 'dispatcher safely cleans used-token jobs before selecting work');
  const continued = await outbox.processNextPasswordResetOutboxItem();
  assert.equal(continued.outcome, 'active', 'dispatcher skips cancelled/used-token jobs and continues with newer work');
  assert.equal(state.jobs.find((job) => job.id === newerUserJob.id).status, 'ACTIVE');

  const expiryJob = await queueOne();
  const expiryToken = state.tokens.find((token) => token.id === expiryJob.tokenId);
  expiryToken.expiresAt = new Date(Date.now() - 1000);
  await outbox.processNextPasswordResetOutboxItem();
  assert.equal(expiryJob.status, 'FAILED', 'expired outbox jobs become terminal');
  console.log('password-reset-outbox-test: queue, concurrency, retries, encryption and legacy scenarios passed (mocked; no database or email used)');
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
