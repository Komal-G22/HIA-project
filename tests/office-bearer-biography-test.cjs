const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib/cms/officeBearerContent.ts'), 'utf8');
const output = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
const loaded = { exports: {} };
new Function('module', 'exports', output)(loaded, loaded.exports);

const { withOfficeBearerBiography, officeBearerBiographyForLocale, officeBearerValueForSave } = loaded.exports;
const existing = {
  name: 'Existing Bearer', designation: 'President', image: 'https://images.example.test/president.webp',
  legacyField: 'preserved',
};
const extended = withOfficeBearerBiography(existing);
assert.equal(extended.name, existing.name);
assert.equal(extended.designation, existing.designation);
assert.equal(extended.image, existing.image);
assert.equal(extended.legacyField, existing.legacyField);
assert.deepEqual(extended.biography, { en: '', kn: '' });
assert.equal(Object.hasOwn(existing, 'biography'), false, 'Normalization does not mutate the loaded record');

const bilingual = withOfficeBearerBiography({
  name: 'Bilingual Bearer', designation: 'Secretary', image: '/office/secretary.jpg',
  biography: { en: 'English biography', kn: 'ಕನ್ನಡ ಜೀವನಚರಿತ್ರೆ' },
});
assert.equal(officeBearerBiographyForLocale(bilingual, 'en'), 'English biography');
assert.equal(officeBearerBiographyForLocale(bilingual, 'kn'), 'ಕನ್ನಡ ಜೀವನಚರಿತ್ರೆ');
assert.equal(officeBearerBiographyForLocale({ biography: { en: 'English only', kn: '' } }, 'kn'), '');
assert.equal(officeBearerBiographyForLocale({ biographyEn: 'English legacy', biographyKn: 'ಕನ್ನಡ legacy' }, 'kn'), 'ಕನ್ನಡ legacy');

const arrayRecord = [{ name: 'Array Bearer', designation: 'Treasurer', image: '/treasurer.jpg' }];
const savedArray = officeBearerValueForSave(arrayRecord, 'Ignored by array schema', 'Ignored by array schema', [withOfficeBearerBiography(arrayRecord[0])]);
assert.equal(Array.isArray(savedArray), true, 'Legacy array-shaped CMS values keep their original shape');
assert.equal(savedArray[0].image, arrayRecord[0].image);

const objectRecord = { teamName: 'Existing Team', tenure: '2026–2028', customMetadata: 'preserve me', officeBearers: [existing] };
const savedObject = officeBearerValueForSave(objectRecord, objectRecord.teamName, objectRecord.tenure, [extended]);
assert.equal(savedObject.teamName, 'Existing Team');
assert.equal(savedObject.tenure, '2026–2028');
assert.equal(savedObject.customMetadata, 'preserve me');
assert.equal(savedObject.officeBearers[0].image, existing.image);

const adminSource = fs.readFileSync(path.join(root, 'src/app/(dashboard)/admin/content/page.tsx'), 'utf8');
const publicSource = fs.readFileSync(path.join(root, 'src/app/[locale]/(public)/about/page.tsx'), 'utf8');
assert.match(adminSource, /accept="image\/jpeg,image\/png,image\/webp"/);
assert.match(adminSource, /file\.size > 5 \* 1024 \* 1024/);
assert.match(adminSource, /request\.upload\.onprogress/);
assert.match(adminSource, /URL\.createObjectURL\(file\)/);
assert.match(adminSource, /form\.append\('key', 'office-bearers'\)/);
assert.match(publicSource, /officeBearerBiographyForLocale\(bearer, locale\)/);
assert.match(publicSource, /\{biography && <p/);

console.log('Office Bearer biography compatibility tests passed (no database or Blob calls).');
