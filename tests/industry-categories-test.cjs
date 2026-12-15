const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const definitions = read('lib/industryCategories.ts');
const publicPage = read('src/app/[locale]/(public)/industries/page.tsx');
const detailPage = read('src/app/[locale]/(public)/industries/[slug]/page.tsx');
const directory = read('frontend/components/industry/IndustryCompanyDirectory.tsx');
const api = read('src/app/api/admin/industry-categories/route.ts');
const adminPage = read('src/app/(dashboard)/admin/industry-categories/page.tsx');
const proposal = JSON.parse(read('docs/industry-classification-proposal.json'));
const { normalizeCompanyName, matchIndustryProposal } = require('../scripts/industry-company-matching.cjs');

const ids = [...definitions.matchAll(/\{ id: '([^']+)', en:/g)].map((match) => match[1]);
assert.equal(ids.length, 11, 'the directory defines exactly eleven categories');
assert.equal(new Set(ids).size, 11, 'category slugs are unique and cannot create duplicate category matches');
assert.deepEqual(ids, [
  'manufacturing-heavy-machinery', 'engineering-structural-fabrication', 'automotive-auto-components',
  'food-beverage-processing', 'logistics-warehousing-supply-chain', 'it-telecom-digital-hardware',
  'chemicals-polymers-packaging', 'pharma-biotech-healthcare', 'building-materials-glass-stone-ceramics',
  'textiles-apparel-lifestyle-goods', 'printing-publishing-general-enterprises',
], 'category order and stable SEO slugs match the requested order');
assert.equal(Object.values(proposal).reduce((sum, names) => sum + names.length, 0), 91, 'the supplied classification includes 91 entries');
assert.equal(new Set(Object.values(proposal).flat().map(normalizeCompanyName)).size, 91, 'no normalized company name appears in multiple categories');
assert.equal(proposal['Logistics, Warehousing & Supply Chain'].length, 0, 'the empty logistics category remains available');
assert.equal(normalizeCompanyName('PARSONS Nutritions Pvt. Ltd.,'), normalizeCompanyName('Parsons Nutritions Private Limited'), 'company matching tolerates case, punctuation, spacing and equivalent legal suffixes');
const matchChecks = matchIndustryProposal({ Category: ['Pvt. Ltd. Co.', 'Unknown Ltd', 'Duplicate Co'] }, [
  { id: 'one', name: 'Private Limited Co' },
  { id: 'two', name: 'Duplicate Co' },
  { id: 'three', name: 'Duplicate Co' },
]);
assert.equal(matchChecks.resolved.length, 1, 'a single normalized record match resolves safely');
assert.equal(matchChecks.ambiguous.length, 1, 'duplicate database names remain ambiguous rather than arbitrarily selecting a company');
assert.equal(matchChecks.unmatched.length, 1, 'unmatched names remain for review');

assert.match(definitions, /status === 'ACTIVE' && company\.isPublic === true/, 'public visibility requires active and public member records');
assert.match(publicPage, /status: 'ACTIVE', isPublic: true/, 'category cards count only approved active, public records');
assert.match(publicPage, /groupBy\(/, 'industry card counts are computed dynamically from database groups');
assert.equal((publicPage.match(/Explore Members by Industry/g) || []).length, 1, 'the page contains one real member industry directory heading');
assert.equal((publicPage.match(/\{INDUSTRY_CATEGORIES\.map\(/g) || []).length, 1, 'the directory renders one set of industry cards');
assert.doesNotMatch(publicPage, /industriesCms\.sectors|industriesCms\.statisticsNotice|Key Industrial Sectors|Manufacturing Profile|unitsCount|keyProducts/, 'legacy dummy sector cards and their estimate fields are not rendered by the Industries page');
assert.match(detailPage, /where: \{ sector: category\.en, status: 'ACTIVE', isPublic: true \}/, 'category listings are filtered to only publicly visible companies');
assert.match(directory, /CompanyLogo/, 'both industry views reuse the existing company logo component');
assert.match(directory, /`\/members\/\$\{encodeURIComponent\(company\.membershipNo \|\| company\.id\)\}`/, 'company cards link to the existing profile route and identifier');
assert.match(directory, /useState<ViewMode>\('list'\)/, 'industry directory defaults to list view');
assert.match(directory, /aria-label="List view"[\s\S]*?aria-pressed=\{view === 'list'\}/, 'list toggle has an accessible label and pressed state');
assert.match(directory, /aria-label="Grid view"[\s\S]*?aria-pressed=\{view === 'grid'\}/, 'grid toggle has an accessible label and pressed state');
assert.equal((directory.match(/companies\.map\(/g) || []).length, 2, 'every company is rendered in both views');
assert.equal((directory.match(/<Link href=\{profile\}/g) || []).length, 2, 'both views preserve the company profile action');
assert.match(directory, /space-y-3[\s\S]*?sm:flex-row sm:items-center/, 'list view stacks on narrow screens and aligns rows at tablet widths');
assert.match(directory, /grid gap-5 sm:grid-cols-2 xl:grid-cols-3/, 'grid view preserves mobile, tablet and three-column desktop breakpoints');
assert.match(directory, /localStorage\.getItem\(STORAGE_KEY\)/, 'saved view is restored on the client after hydration');
assert.match(api, /user\?\.role === 'ADMIN'/, 'industry assignment API requires server-side admin authorization');
assert.match(api, /company\.updateMany/, 'category assignment updates an existing company record');
assert.doesNotMatch(api, /company\.create/, 'assignment cannot create companies');
assert.match(api, /data: \{ sector: category\?\.en \|\| 'Not specified' \}/, 'assignment mutation only changes the existing sector field');
assert.match(adminPage, /Unassigned · current value/, 'uncertain existing categories are presented for review');
assert.match(adminPage, /Save/, 'admin can save a reviewed assignment');

console.log('Industry category directory invariants passed.');
