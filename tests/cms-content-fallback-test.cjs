const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');

function loadTypeScript(relativePath) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const output = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  });
  const loaded = { exports: {} };
  new Function('module', 'exports', output)(loaded, loaded.exports);
  return loaded.exports;
}

const { contentWithFallback } = loadTypeScript('lib/cms/contentFallback.ts');
const defaults = loadTypeScript('lib/cms/siteContentDefaults.ts');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

const originalDefaults = {
  heading: 'Original public heading',
  nested: { copy: 'Original section text', visible: true },
  cards: [
    { title: 'Original card one', image: '/images/one.jpg' },
    { title: 'Original card two', image: '/images/two.jpg' },
  ],
};

// Missing and incomplete records retain prior content without mutating defaults.
for (const saved of [undefined, null, {}]) {
  assert.deepEqual(contentWithFallback(originalDefaults, saved), originalDefaults);
}
assert.deepEqual(originalDefaults.heading, 'Original public heading');
assert.deepEqual(
  contentWithFallback(originalDefaults, {
    heading: '',
    nested: { copy: '  ' },
    cards: [],
  }),
  {
    heading: '',
    nested: { copy: '', visible: true },
    cards: originalDefaults.cards,
  },
  'Explicitly cleared text remains blank instead of reverting to its hardcoded default'
);

const published = contentWithFallback(originalDefaults, {
  heading: 'Published CMS heading',
  nested: { copy: 'Published section text' },
  cards: [{ title: 'Published card' }],
});
assert.equal(published.heading, 'Published CMS heading');
assert.equal(published.nested.copy, 'Published section text');
assert.equal(published.nested.visible, true);
assert.deepEqual(published.cards, [{ title: 'Published card', image: '/images/one.jpg' }]);
assert.deepEqual(contentWithFallback(originalDefaults, { cards: [null] }).cards, [originalDefaults.cards[0]]);

const legacyContent = contentWithFallback(originalDefaults, {
  nested: { copy: 'Existing legacy CMS text' },
  cards: [{ title: 'Existing legacy card', image: '/uploads/legacy.jpg' }],
});
assert.equal(legacyContent.heading, originalDefaults.heading);
assert.equal(legacyContent.cards[0].image, '/uploads/legacy.jpg');

const unpublishedRecord = { isPublished: false, value: { heading: 'Draft must not be public' } };
const publishedRecord = { isPublished: true, value: { heading: 'Published CMS heading' } };
assert.equal(
  contentWithFallback(originalDefaults, unpublishedRecord.isPublished ? unpublishedRecord.value : undefined).heading,
  originalDefaults.heading
);
assert.equal(
  contentWithFallback(originalDefaults, publishedRecord.isPublished ? publishedRecord.value : undefined).heading,
  'Published CMS heading'
);

const contactDefaults = defaults.CONTACT_PAGE_DEFAULTS;
for (const locale of ['en', 'kn']) {
  const localizedContact = contentWithFallback(contactDefaults, {
    address: `Updated ${locale} address`,
    phone: '',
    email: `secretariat-${locale}@hia.example`,
  });
  assert.equal(localizedContact.phone, '', `${locale} can remove the published phone`);
  assert.equal(localizedContact.email, `secretariat-${locale}@hia.example`);
}

assert.deepEqual(defaults.HOME_STATISTICS_DEFAULTS, {
  totalMemberIndustries: '450+',
  industrialAcresDeveloped: '3,200+',
  directEmploymentGenerated: '65,000+',
  annualExportTurnover: '₹4,800 Cr+',
});
for (const locale of ['en', 'kn']) {
  const messages = JSON.parse(fs.readFileSync(path.join(root, `messages/${locale}.json`), 'utf8'));
  assert.ok(messages.home.heading && messages.home.captionCnc && messages.footer.administrativeAddress);
}

assert.match(read('src/app/[locale]/(public)/page.tsx'), /mergeHomeContent\(HOME_PAGE_DEFAULTS, cms\.home_cms\)/);
assert.match(read('src/app/[locale]/(public)/page.tsx'), /mergeHomeContent\(HOME_STATISTICS_DEFAULTS, cms\.home_statistics\)/);
assert.match(read('src/app/[locale]/(public)/about/page.tsx'), /contentWithFallback\(ABOUT_PAGE_DEFAULTS, localized\)/);
assert.match(read('src/app/[locale]/(public)/about/page.tsx'), /setOfficeBearers\(bearerContent\)/);
assert.match(read('src/app/[locale]/(public)/industries/page.tsx'), /contentWithFallback\(defaults, saved\)/);
assert.match(read('src/app/[locale]/(public)/contact/page.tsx'), /contentWithFallback\(CONTACT_PAGE_DEFAULTS, localized\)/);
assert.match(read('frontend/components/layout/Footer.tsx'), /contentWithFallback\(/);
assert.match(read('src/app/api/content/route.ts'), /where: showAll \? undefined : \{ isPublished: true \}/);

console.log('CMS fallback regression tests passed (no database access).');
