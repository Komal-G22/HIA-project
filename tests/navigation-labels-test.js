const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const en = JSON.parse(fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8'));
const kn = JSON.parse(fs.readFileSync(path.join(root, 'messages/kn.json'), 'utf8'));
const hi = JSON.parse(fs.readFileSync(path.join(root, 'messages/hi.json'), 'utf8'));
const ta = JSON.parse(fs.readFileSync(path.join(root, 'messages/ta.json'), 'utf8'));
const te = JSON.parse(fs.readFileSync(path.join(root, 'messages/te.json'), 'utf8'));
const navbar = fs.readFileSync(path.join(root, 'frontend/components/layout/Navbar.tsx'), 'utf8');
const messageLoader = fs.readFileSync(path.join(root, 'lib/cms/loadPublicMessages.ts'), 'utf8');
const industriesPage = fs.readFileSync(path.join(root, 'src/app/[locale]/(public)/industries/page.tsx'), 'utf8');
const defaults = fs.readFileSync(path.join(root, 'lib/cms/siteContentDefaults.ts'), 'utf8');
const resourcesPage = fs.readFileSync(path.join(root, 'src/app/[locale]/(public)/resources/page.tsx'), 'utf8');

const keys = ['home', 'about', 'industries', 'members', 'events', 'resources', 'jobs', 'contact'];
const expectedEnglish = ['Home', 'Who We Are', 'Industries', 'Members Directory', 'Events', 'Resources', 'Jobs', 'Contact Us'];
const expectedKannada = ['ಮುಖಪುಟ', 'ನಮ್ಮ ಬಗ್ಗೆ', 'ಕೈಗಾರಿಕೆಗಳು', 'ಸದಸ್ಯರ ಡೈರೆಕ್ಟರಿ', 'ಕಾರ್ಯಕ್ರಮಗಳು', 'ಸಂಪನ್ಮೂಲಗಳು', 'ಉದ್ಯೋಗಗಳು', 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ'];

const expectedHindi = ['मुखपृष्ठ', 'हमारे बारे में', 'उद्योग', 'सदस्य निर्देशिका', 'कार्यक्रम', 'संसाधन', 'नौकरियाँ', 'संपर्क करें'];
const expectedTamil = ['முகப்பு', 'எங்களைப் பற்றி', 'தொழில்கள்', 'உறுப்பினர் அடைவு', 'நிகழ்வுகள்', 'வளங்கள்', 'வேலைகள்', 'தொடர்பு கொள்ள'];
const expectedTelugu = ['హోమ్', 'మా గురించి', 'పరిశ్రమలు', 'సభ్యుల డైరెక్టరీ', 'కార్యక్రమాలు', 'వనరులు', 'ఉద్యోగాలు', 'సంప్రదించండి'];

for (const [locale, messages, expected] of [
  ['English', en, expectedEnglish], ['Kannada', kn, expectedKannada],
  ['Hindi', hi, expectedHindi], ['Tamil', ta, expectedTamil], ['Telugu', te, expectedTelugu],
]) {
  assert.deepEqual(keys.map((key) => messages.navigation[key]), expected, `${locale} canonical navigation labels match and are ordered`);
  assert.deepEqual(Object.keys(messages.navigation).sort(), Object.keys(en.navigation).sort(), `${locale} navigation keys match English`);
  assert(!messages.navigation.eventsCalendar, `${locale} has no removed Events & Calendar key`);
  assert(!messages.navigation.opportunities, `${locale} has no obsolete navigation Opportunities key`);
}

function assertNavOrder(section, sectionName) {
  let previous = -1;
  for (const key of keys) {
    const position = section.indexOf(`t('${key}')`);
    assert(position > previous, `${sectionName} uses ${key} in canonical order`);
    previous = position;
  }
}

const desktopStart = navbar.indexOf('/* ROW 2: DESKTOP NAVIGATION');
const mobileStart = navbar.indexOf('/* MOBILE / TABLET NAVIGATION');
assert(desktopStart >= 0 && mobileStart > desktopStart, 'desktop and mobile navigation sections exist');
assertNavOrder(navbar.slice(desktopStart, mobileStart), 'Desktop navigation');
assertNavOrder(navbar.slice(mobileStart), 'Mobile navigation');

assert(!navbar.includes("t('eventsCalendar')"), 'legacy Events & Calendar label is not used in navigation');
assert(/<h1[^>]*>\s*Resources\s*<\/h1>/.test(resourcesPage), 'Resources page heading matches the navigation label');
assert(!en.navigation.eventsCalendar && !kn.navigation.eventsCalendar, 'duplicate Events & Calendar keys are removed');
assert(!en.navigation.opportunities && !kn.navigation.opportunities, 'duplicate Opportunities (Jobs) keys are removed');
assert(messageLoader.includes('CANONICAL_NAVIGATION_LABELS'), 'CMS message overrides cannot replace canonical navigation labels');
assert(navbar.includes('href="/opportunities"'), 'the opportunity route remains available under the Jobs navigation label');

assert(defaults.includes("heading: 'Harohalli Industrial Association'"), 'Industries default heading uses the organization name');
assert(industriesPage.includes("savedHeading === 'Harohalli Industrial Area'"), 'legacy saved Industries heading is corrected at render time');
assert(industriesPage.includes("? 'Harohalli Industrial Association'"), 'Industries page heading falls back to the organization name');
assert(industriesPage.includes('Harohalli Industrial Association`,') || industriesPage.includes('Harohalli Industrial Association"'), 'Industries metadata uses the organization name');

console.log('Navigation label and Industries heading checks passed.');
