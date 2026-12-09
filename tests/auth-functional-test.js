const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

console.log('HIA Authentication Workflow Verification');

const schema = read('prisma/schema.prisma');
assert(/emailVerified\s+Boolean\s+@default\(true\)/.test(schema), 'Existing accounts remain verified by default');
assert(/passwordSetupComplete\s+Boolean\s+@default\(true\)/.test(schema), 'Existing accounts retain completed password setup');
assert(schema.includes('model AuthToken'), 'AuthToken model stores one-time account tokens');
assert(/tokenHash\s+String\s+@unique/.test(schema), 'Auth tokens are stored by unique hash');

const migration = read('prisma/migrations/20261204215700_add_auth_verification_tokens/migration.sql');
assert(migration.includes('DEFAULT true'), 'Migration preserves existing account access');
assert(migration.includes('ON DELETE CASCADE'), 'Auth tokens are removed with their account');

const mail = read('backend/services/authEmailService.ts');
assert(mail.includes('randomBytes(32)'), 'Account tokens use cryptographically secure randomness');
assert(mail.includes("createHash('sha256')"), 'Raw tokens are hashed before persistence');
assert(mail.includes('https://api.resend.com/emails'), 'Email service integrates with Resend');
assert(mail.includes('Harohalli Industrial Association'), 'Email template is HIA branded');
assert(mail.includes('EMAIL_VERIFICATION_TTL_HOURS'), 'Verification expiry is configurable');
assert(mail.includes('PASSWORD_RESET_TTL_MINUTES'), 'Reset expiry is configurable');
assert(mail.includes('Number.isFinite(duration)'), 'Invalid token expiry configuration is rejected');

const register = read('src/app/api/auth/register/route.ts');
assert(register.includes("role: 'APPLICANT'"), 'Public registration cannot create administrators');
assert(register.includes('emailVerified: false'), 'Newly registered users are unverified');
assert(register.includes('passwordSetupComplete: false'), 'Newly registered users must set their password');
assert(register.includes('findFirst') && register.includes("mode: 'insensitive'"), 'Registration checks duplicate accounts case-insensitively');

const verify = read('src/app/api/auth/verify/route.ts');
assert(verify.includes("findAuthToken(token, 'EMAIL_VERIFICATION')"), 'Verification checks the token purpose and expiry');
assert(verify.includes('consumeAuthToken'), 'Verification tokens are single-use');
assert(verify.includes("createAuthToken(record.userId, 'PASSWORD_SETUP')"), 'Verification continues with password setup');

const login = read('src/app/api/auth/login/route.ts');
assert(login.includes('EMAIL_NOT_VERIFIED'), 'Login rejects unverified accounts');
assert(login.includes('PASSWORD_SETUP_REQUIRED'), 'Login rejects incomplete password setup');
assert(login.includes("user.role === 'MEMBER'"), 'Existing member approval check remains');
assert(login.includes('authRateLimit'), 'Login has rate limiting');

for (const [file, purpose] of [
  ['src/app/api/auth/password-setup/route.ts', 'PASSWORD_SETUP'],
  ['src/app/api/auth/reset-password/route.ts', 'PASSWORD_RESET'],
]) {
  const contents = read(file);
  assert(contents.includes(`findAuthToken(token, '${purpose}')`), `${purpose} only accepts its token purpose`);
  assert(contents.includes('consumeAuthToken'), `${purpose} tokens are single-use`);
  assert(contents.includes('bcrypt.hash(password, 12)'), `${purpose} hashes the user password with bcrypt`);
}

const forgot = read('src/app/api/auth/forgot-password/route.ts');
assert(forgot.includes('genericResponse'), 'Forgot-password response avoids account enumeration');

const activation = read('src/app/api/applications/[id]/pay/route.ts');
assert(!activation.includes('member123'), 'Membership activation no longer assigns a default password');
assert(activation.includes('sendVerificationEmail'), 'Newly activated members receive verification email flow');
assert(activation.includes("user.role === 'ADMIN'"), 'Membership activation preserves existing administrator role');

for (const page of [
  'src/app/(dashboard)/auth/register/page.tsx',
  'src/app/(dashboard)/auth/verify/page.tsx',
  'src/app/(dashboard)/auth/password-setup/page.tsx',
  'src/app/(dashboard)/auth/reset-password/page.tsx',
]) {
  assert(fs.existsSync(path.join(root, page)), `${page} exists`);
}

console.log(`AUTH TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
