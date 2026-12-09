const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib/shared/validation.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const moduleExports = {};
vm.runInNewContext(compiled, { exports: moduleExports, module: { exports: moduleExports }, require });

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed += 1;
  } else {
    console.error(`[FAIL] ${message}`);
    failed += 1;
  }
}

for (const phone of ['9876543210', '8765432109', '+91 9876543210', '+919876543210']) {
  assert(moduleExports.normalizeIndianMobile(phone) === '+91' + phone.replace(/\D/g, '').slice(-10), `Accept and normalize mobile: ${phone}`);
}

for (const phone of ['987654321', '98765432109', '1234567890', '98765abc10', '98765', '', '+91 98765432109', '+911234567890']) {
  assert(moduleExports.normalizeIndianMobile(phone) === null, `Reject invalid mobile: ${phone || '(empty)'}`);
}

for (const email of ['user@gmail.com', 'contact@hiaharohalli.org', 'admin@example.com']) {
  assert(moduleExports.isValidEmail(email), `Accept valid email: ${email}`);
}

for (const email of ['usergmail.com', 'user@', '@gmail.com', 'user@gmail', 'user gmail@gmail.com', 'user@@gmail.com']) {
  assert(!moduleExports.isValidEmail(email), `Reject invalid email: ${email}`);
}

assert(moduleExports.normalizeEmail('  User@Example.com  ') === 'user@example.com', 'Trim and lowercase normalized email');
assert(moduleExports.normalizeRequiredText('  ', 1, 120) === null, 'Reject empty required text');

const registration = fs.readFileSync(path.join(root, 'src/app/api/auth/register/route.ts'), 'utf8');
assert(registration.includes('mode: \'insensitive\''), 'Registration checks normalized email duplicates case-insensitively');
assert(registration.includes('normalizeIndianMobile(body.phone)'), 'Registration validates mobile number on the server');

for (const [file, description] of [
  ['src/app/api/auth/login/route.ts', 'login'],
  ['src/app/api/inquiries/route.ts', 'contact inquiries'],
  ['src/app/api/applications/route.ts', 'membership applications'],
  ['src/app/api/events/[id]/register/route.ts', 'event participants'],
  ['src/app/api/opportunities/[id]/apply/route.ts', 'job applications'],
  ['src/app/api/profile/route.ts', 'profile updates'],
  ['src/app/api/members/[id]/route.ts', 'company profile updates'],
]) {
  const route = fs.readFileSync(path.join(root, file), 'utf8');
  assert(route.includes('normalizeEmail') || route.includes('normalizeIndianMobile') || route.includes('normalizeIndianContactPhone'), `Server-side validation is applied to ${description}`);
}

const validationUi = fs.readFileSync(path.join(root, 'frontend/components/forms/validation.tsx'), 'utf8');
assert(validationUi.includes("validationText(language, 'validEmail')"), 'Frontend email errors use the selected language');
assert(validationUi.includes("'validIndianMobile'"), 'Frontend mobile errors use the selected language');

const messagesEn = JSON.parse(fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8')).validation;
const messagesKn = JSON.parse(fs.readFileSync(path.join(root, 'messages/kn.json'), 'utf8')).validation;
assert(messagesEn.validIndianMobile && messagesKn.validIndianMobile, 'Mobile validation messages exist in English and Kannada');
assert(messagesEn.validEmail && messagesKn.validEmail, 'Email validation messages exist in English and Kannada');

console.log(`VALIDATION TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
