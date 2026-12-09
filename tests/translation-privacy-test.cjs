const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const sourcePath = path.join(
  __dirname,
  '..',
  'lib',
  'shared',
  'translationPrivacy.ts'
);
const source = fs.readFileSync(sourcePath, 'utf8');
const javascript = ts.transpile(source, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
});
const loadedModule = { exports: {} };

vm.runInNewContext(javascript, {
  exports: loadedModule.exports,
  module: loadedModule,
  require,
});

const { shouldSkipTranslation } = loadedModule.exports;
const protectedValues = [
  'admin@example.com',
  '29ABCDE1234F1Z5',
  '550e8400-e29b-41d4-a716-446655440000',
  'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature',
  '+91 9876543210',
  'HIA-2025-001',
  '1234567890',
];

for (const value of protectedValues) {
  assert.equal(shouldSkipTranslation(value), true, `Protects ${value}`);
}

for (const text of [
  'Industrial Scale & Impact',
  'Upcoming Events & Workshops',
  'Apply for HIA Membership',
]) {
  assert.equal(shouldSkipTranslation(text), false, `Allows translation of ${text}`);
}

const service = fs.readFileSync(
  path.join(__dirname, '..', 'backend', 'services', 'translationService.ts'),
  'utf8'
);
assert.match(service, /translatableItems = uniqueItems\.filter/);
assert.match(service, /isProtectedTranslationText\(item\.text\)/);

console.log(`Translation privacy: ${protectedValues.length + 3} checks passed.`);
