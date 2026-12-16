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
assert(schema.includes('model PasswordResetOutbox'), 'Password reset delivery state is durable in the database');
assert(schema.includes('enum PasswordResetOutboxStatus'), 'Outbox transitions use constrained delivery states');
const outboxMigration = read('prisma/migrations/20261216100000_add_password_reset_outbox/migration.sql');
assert(outboxMigration.includes('CREATE TABLE "PasswordResetOutbox"'), 'Outbox migration creates the durable queue locally');
assert(outboxMigration.includes('"idempotencyKey"') && outboxMigration.includes('"leaseExpiresAt"') && outboxMigration.includes('"providerAcceptedAt"'), 'Outbox supports idempotent retries, accepted-send recovery and worker crash recovery');
assert(outboxMigration.includes('"leaseToken"'), 'Outbox persists per-claim lease ownership fencing');
assert(outboxMigration.includes('"requestSequence"'), 'Outbox serializes requests for each user');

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

const setupPassword = read('src/app/api/auth/password-setup/route.ts');
assert(setupPassword.includes("findAuthToken(token, 'PASSWORD_SETUP')"), 'Password setup accepts only setup tokens');
assert(setupPassword.includes('consumeAuthToken'), 'Password setup tokens remain single-use');
assert(setupPassword.includes('bcrypt.hash(password, 12)'), 'Password setup hashes with bcrypt');

const resetPassword = read('src/app/api/auth/reset-password/route.ts');
assert(resetPassword.includes("findAuthToken(token, 'PASSWORD_RESET')"), 'Password reset accepts only reset tokens');
assert(resetPassword.includes('bcrypt.hash(password, 12)'), 'Password reset hashes with bcrypt');
assert(resetPassword.includes('prisma.$transaction(async (tx)'), 'Reset password and token consumption are atomic');
assert(!resetPassword.includes('consumeAuthToken(record.id)'), 'Reset token is not consumed before the password transaction');

const passwordPolicy = read('lib/shared/passwordPolicy.ts');
assert(passwordPolicy.includes('PASSWORD_MIN_LENGTH = 10'), 'Shared password policy uses a ten-character minimum');
assert(passwordPolicy.includes('/[^A-Za-z0-9]/'), 'Shared password policy requires a special character');

const forgot = read('src/app/api/auth/forgot-password/route.ts');
assert(forgot.includes('genericResponse'), 'Forgot-password response avoids account enumeration');
assert(forgot.includes('sendPasswordResetEmail(user)'), 'Known eligible accounts enqueue reset delivery without changing generic responses');
const resetOutbox = read('backend/services/passwordResetOutbox.ts');
assert(resetOutbox.includes('SUPERSEDED_BY_NEWER_REQUEST'), 'Stale queued requests cannot activate');
assert(resetOutbox.includes('leaseExpiresAt'), 'Expired worker leases are retryable');
assert(resetOutbox.includes('leaseToken: job.leaseToken'), 'State changes verify ownership of the current lease');
assert(resetOutbox.includes('t."usedAt" IS NOT NULL'), 'Dispatcher cleans up already-used reset tokens');
assert(resetOutbox.includes('decryptPasswordResetPayload'), 'Worker retries decrypt the same encrypted payload');
const resetApi = read('src/app/api/auth/reset-password/route.ts');
assert(resetApi.includes("status: { in: ['PENDING', 'PROCESSING', 'UNCERTAIN', 'ACTIVE'] }"), 'Successful reset supersedes other outbox jobs atomically');
const authEmail = read('backend/services/authEmailService.ts');
assert(authEmail.includes('resetUrl,') && authEmail.includes('html: content.html'), 'Encrypted jobs retain a stable reset URL and rendered email payload');

const resetValidation = read('src/app/api/auth/reset-password/validate/route.ts');
assert(resetValidation.includes("findAuthToken(token, 'PASSWORD_RESET')"), 'Reset page can validate links without consuming them');
assert(!resetValidation.includes('consumeAuthToken'), 'Link validation does not consume reset tokens');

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
