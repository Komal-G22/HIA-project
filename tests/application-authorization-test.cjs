const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

function loadTypeScriptModule(relativePath, imports = {}) {
  const filename = path.join(root, relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const module = { exports: {} };
  const localRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
      return imports[specifier];
    }
    return require(specifier);
  };
  new Function('require', 'module', 'exports', compiled)(
    localRequire,
    module,
    module.exports
  );
  return module.exports;
}

const validation = loadTypeScriptModule('lib/shared/validation.ts');
const access = loadTypeScriptModule('backend/services/applicationAccess.ts', {
  '../../lib/shared/validation': validation,
});
const applicant = { id: 'applicant-1', email: 'Member@Example.com', role: 'APPLICANT' };
const member = { id: 'member-1', email: 'member@example.com', role: 'MEMBER' };
const administrator = { id: 'admin-1', email: 'admin@example.com', role: 'ADMIN' };
const otherApplicant = { id: 'applicant-2', email: 'other@example.com', role: 'APPLICANT' };

function test(name, assertion) {
  assertion();
  console.log(`[PASS] ${name}`);
}

test('unauthenticated application access is rejected with 401', () => {
  assert.deepStrictEqual(access.getApplicationAccessDenial(null), {
    status: 401,
    error: 'Authentication required.',
  });
});

test('an applicant can read their own application using normalized email', () => {
  assert.strictEqual(
    access.getApplicationAccessDenial(applicant, ' member@example.com '),
    null
  );
});

test('an applicant cannot read another applicant application and receives 404', () => {
  assert.strictEqual(
    access.getApplicationAccessDenial(applicant, 'other@example.com').status,
    404
  );
});

test('an active member can read their own application', () => {
  assert.strictEqual(
    access.getApplicationAccessDenial(member, 'MEMBER@example.com'),
    null
  );
});

test('authorized administrators can read any application', () => {
  assert.strictEqual(
    access.getApplicationAccessDenial(administrator, 'other@example.com'),
    null
  );
});

test('authenticated roles outside the applicant, member, and admin roles are forbidden', () => {
  assert.strictEqual(
    access.getApplicationAccessDenial(
      { id: 'user-1', email: 'user@example.com', role: 'GUEST' },
      'user@example.com'
    ).status,
    403
  );
});

test('admin-only routes reject anonymous and non-admin users', () => {
  assert.strictEqual(access.getAdminAccessDenial(null).status, 401);
  assert.strictEqual(access.getAdminAccessDenial(otherApplicant).status, 403);
  assert.strictEqual(access.getAdminAccessDenial(administrator), null);
});

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const statusRoute = read('src/app/api/applications/status/route.ts');
const documentRoute = read('src/app/api/applications/documents/[id]/route.ts');
const adminApplicationRoute = read('src/app/api/applications/[id]/route.ts');
const adminApplicationsRoute = read('src/app/api/applications/route.ts');
const paymentRoute = read('src/app/api/applications/[id]/pay/route.ts');
const adminStatsRoute = read('src/app/api/admin/stats/route.ts');
const publicStatusPage = read('src/app/[locale]/(public)/application-status/page.tsx');

test('application status route authenticates before querying and checks ownership before responding', () => {
  assert(statusRoute.indexOf('getCurrentUser()') < statusRoute.indexOf('findFirst('));
  assert(statusRoute.includes('getApplicationAccessDenial(user)'));
  assert(statusRoute.includes('getApplicationAccessDenial(user, application.email)'));
});

test('document retrieval authenticates and returns the same 404 for a non-owner', () => {
  assert(documentRoute.includes('getCurrentUser()'));
  assert(documentRoute.includes('getApplicationAccessDenial(user, document.application.email)'));
  assert(documentRoute.includes('status: ownershipDenial.status'));
});

test('application details and updates remain administrator-only', () => {
  assert.strictEqual((adminApplicationRoute.match(/getAdminAccessDenial\(user\)/g) || []).length, 2);
  assert(adminApplicationsRoute.includes('getAdminAccessDenial(user)'));
  assert(adminStatsRoute.includes('getAdminAccessDenial(user)'));
});

test('payment verification and membership activation remain administrator-only', () => {
  assert(paymentRoute.includes('getAdminAccessDenial(user)'));
  assert(paymentRoute.indexOf('getAdminAccessDenial(user)') < paymentRoute.indexOf('findFirst('));
  assert(publicStatusPage.includes('href="/contact"'));
});

test('public status page no longer submits unverified payment activation', () => {
  assert(!publicStatusPage.includes('/pay`'));
  assert(publicStatusPage.includes('/auth?redirect='));
  assert(publicStatusPage.includes('/auth/register'));
  assert(!publicStatusPage.includes('APP-2026-1042'));
});

console.log('APPLICATION AUTHORIZATION TESTS PASSED');
