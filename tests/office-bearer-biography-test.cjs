const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib/cms/officeBearerContent.ts'), 'utf8');
const output = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
const loaded = { exports: {} };
new Function('module', 'exports', output)(loaded, loaded.exports);

const {
  withOfficeBearerBiography,
  officeBearerBiographyForLocale,
  officeBearerValueForSave,
  officeBearerProfiles,
  officeBearerValueForPublic,
} = loaded.exports;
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

const publicCmsValue = officeBearerValueForPublic({
  teamName: 'Published Team',
  tenure: '2026–2028',
  internalCmsNote: 'must not be returned',
  officeBearers: [
    {
      id: 'bearer-public-1', name: 'Public Bearer', designation: 'President',
      image: '/office/president.webp', biography: { en: 'English bio', kn: 'Kannada bio', internal: 'private' },
      professionalBackground: { en: 'English background', kn: 'Kannada background', private: 'secret' },
      education: { en: 'Degree', kn: 'ಪದವಿ' }, achievements: { en: 'Award', kn: 'ಪ್ರಶಸ್ತಿ' }, company: 'HIA Member Co',
      isPublished: true, internalCmsNote: 'must not be returned', adminOnlyFlag: true,
    },
    { id: 'bearer-hidden', name: 'Unpublished Bearer', designation: 'Director', isPublished: false, secret: 'not public' },
  ],
});
assert.deepEqual(Object.keys(publicCmsValue).sort(), ['officeBearers', 'teamName', 'tenure']);
assert.equal(publicCmsValue.teamName, 'Published Team');
assert.equal(publicCmsValue.officeBearers.length, 1, 'Unpublished Office Bearers stay filtered');
assert.deepEqual(Object.keys(publicCmsValue.officeBearers[0]).sort(), [
  'achievements', 'biography', 'company', 'designation', 'education', 'id', 'visualCmsId',
  'image', 'name', 'photoUrl', 'professionalBackground',
].sort());
assert.equal(publicCmsValue.officeBearers[0].visualCmsId, 'bearer-public-1');
assert.deepEqual(publicCmsValue.officeBearers[0].biography, { en: 'English bio', kn: 'Kannada bio' });
assert.deepEqual(publicCmsValue.officeBearers[0].professionalBackground, { en: 'English background', kn: 'Kannada background' });
assert.equal(JSON.stringify(publicCmsValue).includes('must not be returned'), false, 'Arbitrary CMS envelope and profile fields are excluded');
assert.equal(JSON.stringify(publicCmsValue).includes('private'), false, 'Localized detail objects expose only English and Kannada values');

const adminProfiles = officeBearerProfiles([{
  id: 'admin-profile', name: 'Admin Bearer', designation: 'Secretary', image: '/office/admin.webp',
  biography: { en: 'Bio', kn: '' }, isPublished: false, privateEditorMetadata: 'retained for admin editing',
}]);
assert.equal(adminProfiles[0].privateEditorMetadata, 'retained for admin editing', 'Admin normalization preserves editable CMS fields');
assert.equal(adminProfiles[0].isPublished, false, 'Admin normalization preserves publication state');

const adminSource = fs.readFileSync(path.join(root, 'src/app/(dashboard)/admin/content/page.tsx'), 'utf8');
const publicSource = fs.readFileSync(path.join(root, 'src/app/[locale]/(public)/about/page.tsx'), 'utf8');
const contentApiSource = fs.readFileSync(path.join(root, 'src/app/api/content/route.ts'), 'utf8');
const detailClientSource = fs.readFileSync(path.join(root, 'frontend/components/leadership/LeadershipProfileDetailsClient.tsx'), 'utf8');
const detailPageSource = fs.readFileSync(path.join(root, 'src/app/[locale]/(public)/about/leadership/[category]/[id]/page.tsx'), 'utf8');
const routingSource = fs.readFileSync(path.join(root, 'src/i18n/routing.ts'), 'utf8');
const leadershipApiSource = fs.readFileSync(path.join(root, 'src/app/api/leadership/route.ts'), 'utf8');
assert.match(adminSource, /accept="image\/jpeg,image\/png,image\/webp"/);
assert.match(adminSource, /file\.size > 5 \* 1024 \* 1024/);
assert.match(adminSource, /request\.upload\.onprogress/);
assert.match(adminSource, /URL\.createObjectURL\(file\)/);
assert.match(adminSource, /form\.append\('key', 'office-bearers'\)/);
assert.match(publicSource, /officeBearerBiographyForLocale\(bearer, locale\)/);
assert.match(publicSource, /\{biography && <p/);
assert.match(contentApiSource, /!adminRequested && key === OFFICE_BEARERS_KEY/);
assert.match(contentApiSource, /!showAll && item\.key === OFFICE_BEARERS_KEY/);
assert.match(adminSource, /office_bearers_2026_2028&all=true/);
assert.match(routingSource, /locales:\s*\['en',\s*'kn'\][\s\S]*localePrefix:\s*'never'/);
assert.match(publicSource, /import\s*\{\s*Link\s*\}\s*from\s*'@\/i18n\/navigation'/);
assert.match(publicSource, /href=\{`\/about\/leadership\//);
assert.match(publicSource, /locale=\{locale as 'en' \| 'kn'\}/);
assert.match(detailClientSource, /import\s*\{\s*Link\s*\}\s*from\s*'@\/i18n\/navigation'/);
assert.match(detailClientSource, /const base = '\/about'/);
assert.match(detailClientSource, /locale=\{locale as 'en' \| 'kn'\}/);
assert.match(detailPageSource, /if \(category !== 'office_bearers'[\s\S]*notFound\(\)/);
assert.match(detailClientSource, /if \(!profile\)/, 'Unknown IDs and unpublished profiles show the unavailable state.');
assert.match(leadershipApiSource, /\.filter\(\(member\) => member\.isPublished\)/, 'Public leadership API excludes unpublished profiles.');

console.log('Office Bearer projection/admin compatibility tests passed (no database or Blob calls).');
