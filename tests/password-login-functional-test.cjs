// End-to-end password login/session checks with a mocked user store; no real accounts or DB access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const root = path.join(__dirname, '..');
const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'test-only-hia-secret-with-at-least-thirty-two-characters';
let cookieValue = '';
const cookieWrites = [];
let users = [];
let lookupFailure = null;
const capturedErrors = [];
const testConsole = { info() {}, warn() {}, error(...args) { capturedErrors.push(args); } };
const prisma = {
  user: {
    async findUnique({ where }) {
      if (lookupFailure) throw lookupFailure;
      if (where.id) return users.find((user) => user.id === where.id) || null;
      if (where.email) return users.find((user) => user.email.toLowerCase() === where.email.toLowerCase()) || null;
      if (where.memberCode) return users.find((user) => user.memberCode === where.memberCode) || null;
      return null;
    },
  },
};

function compile(relativePath, dependencies) {
  const compiled = ts.transpile(fs.readFileSync(path.join(root, relativePath), 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
  const mod = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: mod.exports,
    module: mod,
    require(specifier) {
      if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
      return dependencies[specifier];
    },
    console: testConsole, Promise, Object, Array, Date, Number, String, URL, JSON, RegExp, Boolean, Error, Map,
    process,
  });
  return mod.exports;
}

const dependencies = {
  'server-only': {},
  jsonwebtoken: jwt,
  'next/headers': { cookies: async () => ({ get: () => cookieValue ? { value: cookieValue } : undefined }) },
  '@/backend/db': { __esModule: true, default: prisma, isMissingColumnError: () => false },
  '../db/client': { __esModule: true, default: prisma, isMissingColumnError: () => false },
};
const auth = compile('backend/auth/jwt.ts', dependencies);
const response = (body, init = {}) => ({
  body,
  status: init.status || 200,
  cookies: { set(name, value, options) { cookieWrites.push({ name, value, options }); if (options.maxAge === 0) cookieValue = ''; else cookieValue = value; } },
});
const login = compile('src/app/api/auth/login/route.ts', {
  ...dependencies,
  'next/server': { NextResponse: { json: response } },
  bcryptjs: bcrypt,
  '@/backend/auth': auth,
  '@/backend/services/authRateLimit': { authRateLimit: async () => null },
  '@/lib/shared/validation': compile('lib/shared/validation.ts', {}),
  '@/lib/shared/memberCode': compile('lib/shared/memberCode.ts', {}),
});
const logout = compile('src/app/api/auth/logout/route.ts', {
  'next/server': { NextResponse: { json: response } },
  '@/backend/auth': { SESSION_COOKIE: auth.SESSION_COOKIE },
});

function request(username, password) {
  return new Request('http://local/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
}

async function run() {
  const admin = {
    id: 'admin-test-id', email: 'admin@test.example', name: 'Test Admin', passwordHash: await bcrypt.hash('AdminPass123!', 4),
    role: 'ADMIN', phone: null, profileImageUrl: null, emailVerified: true, passwordSetupComplete: true,
    memberCode: null, mustChangePassword: false, companyId: null, company: null,
  };
  const member = {
    id: 'member-test-id', email: 'member@test.example', name: 'Test Member', passwordHash: await bcrypt.hash('MemberPass123!', 4),
    role: 'MEMBER', phone: null, profileImageUrl: null, emailVerified: true, passwordSetupComplete: true,
    memberCode: 'HIA07', mustChangePassword: false, companyId: 'company-active',
    company: { id: 'company-active', name: 'Test Company', membershipNo: 'HIA07', status: 'ACTIVE' },
  };
  users = [admin, member];

  let result = await login.POST(request(admin.email, 'AdminPass123!'));
  assert.equal(result.status, 200, 'valid administrator credentials are accepted');
  assert.equal(result.body.user.role, 'ADMIN', 'administrator role comes from the stored account');
  const adminCookie = cookieWrites.at(-1);
  assert.equal(adminCookie.options.httpOnly, true, 'session cookie is HttpOnly');
  assert.equal(adminCookie.options.sameSite, 'lax', 'session cookie uses SameSite=Lax');
  assert.equal(adminCookie.options.path, '/', 'session cookie is available to portal routes');
  assert.equal(auth.verifyToken(adminCookie.value).id, admin.id, 'session JWT contains the stored account ID');

  let current = await auth.getCurrentUser();
  assert.equal(current.id, admin.id, 'session persists and resolves to the authenticated account');
  assert.equal(current.role, 'ADMIN', 'session role is reloaded from the database');

  result = await login.POST(request(member.email, 'MemberPass123!'));
  assert.equal(result.status, 200, 'valid active-company member credentials are accepted');
  assert.equal(result.body.user.role, 'MEMBER', 'member role is preserved');
  assert.equal(result.body.user.companyId, member.companyId, 'member session remains attached to its company');

  result = await login.POST(request(admin.email, 'WrongPassword!'));
  assert.equal(result.status, 401, 'invalid password is rejected');
  result = await login.POST(request('unknown@test.example', 'AnyPassword!'));
  assert.equal(result.status, 401, 'unknown email is rejected without account disclosure');

  const inactive = { ...member, id: 'inactive-member-id', email: 'inactive@test.example', companyId: 'company-inactive', company: { ...member.company, status: 'SUSPENDED' } };
  users.push(inactive);
  result = await login.POST(request(inactive.email, 'MemberPass123!'));
  assert.equal(result.status, 403, 'member attached to an inactive company is rejected');

  const unauthorized = { ...admin, id: 'unsupported-role-id', email: 'role@test.example', role: 'SUPERUSER' };
  users.push(unauthorized);
  result = await login.POST(request(unauthorized.email, 'AdminPass123!'));
  assert.equal(result.status, 403, 'unrecognized account role is rejected');

  result = await logout.POST();
  assert.equal(result.status, 200, 'logout succeeds');
  assert.equal(cookieWrites.at(-1).options.maxAge, 0, 'logout expires the session cookie');
  current = await auth.getCurrentUser();
  assert.equal(current, null, 'expired cookie no longer authenticates the account');
  result = await login.POST(request(admin.email, 'AdminPass123!'));
  assert.equal(result.status, 200, 'account can log in again after logout');

  lookupFailure = new Error("Can't reach database server at postgresql://test-user:test-db-password@db.invalid:5432/hia");
  result = await login.POST(request(admin.email, 'AdminPass123!'));
  assert.equal(result.status, 500, 'database failures do not bypass login or create a session');
  assert.match(result.body.error, /Unable to process login/);
  const errorLog = JSON.stringify(capturedErrors);
  assert.match(errorLog, /DATABASE_UNREACHABLE/, 'server log records a safe database failure category');
  assert.equal(errorLog.includes('test-db-password'), false, 'server diagnostic never logs a database password');
  lookupFailure = null;
  console.log('password-login-functional-test: 23 assertions passed (mocked DB, real bcrypt/JWT)');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});
