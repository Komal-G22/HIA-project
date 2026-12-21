const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const english = JSON.parse(fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8'));
const kannada = JSON.parse(fs.readFileSync(path.join(root, 'messages/kn.json'), 'utf8'));

function loadTypeScript(relativePath, dependencies = {}) {
  const output = ts.transpile(fs.readFileSync(path.join(root, relativePath), 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
    jsx: ts.JsxEmit.React,
  });
  const loaded = { exports: {} };
  vm.runInNewContext(output, {
    exports: loaded.exports,
    module: loaded,
    require(specifier) {
      if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
      return dependencies[specifier];
    },
    React,
  });
  return loaded.exports;
}

const defaults = loadTypeScript('lib/cms/siteContentDefaults.ts');
const { contentWithFallback } = loadTypeScript('lib/cms/contentFallback.ts');
const { normalizeIndianContactPhone } = loadTypeScript('lib/shared/validation.ts');
let activeLocale = 'en';
const staleCmsContact = {
  en: {
    email: 'info@harohalli-ia.org / secretariat@hia.org',
    phone: '+91 80 2782 5000 / +91 98450 12345',
    address: english.footer.administrativeAddress,
    workingHours: english.footer.officeHours,
    directionsUrl: 'https://cms.example.test/approved-address',
  },
  kn: {
    email: 'info@harohalli-ia.org / secretariat@hia.org',
    phone: '+91 80 2782 5000 / +91 98450 12345',
    address: kannada.footer.administrativeAddress,
    workingHours: kannada.footer.officeHours,
    directionsUrl: 'https://cms.example.test/approved-address',
  },
};

const icon = () => null;
const phoneIcon = () => React.createElement('span', { 'data-phone-icon': 'true' }, 'PHONE_ICON');
const Footer = loadTypeScript('frontend/components/layout/Footer.tsx', {
  react: React,
  'next/link': {
    __esModule: true,
    default: ({ children, ...props }) => React.createElement('a', props, children),
  },
  'next-intl/server': {
    getLocale: async () => activeLocale,
    getTranslations: async () => {
      const messages = activeLocale === 'kn' ? kannada.footer : english.footer;
      return (key) => messages[key];
    },
  },
  '@/backend/db': {
    __esModule: true,
    default: {
      siteContent: {
        findUnique: async () => ({
          isPublished: true,
          value: JSON.stringify(staleCmsContact),
        }),
      },
    },
  },
  '@/lib/cms/contentFallback': { contentWithFallback },
  '@/lib/cms/siteContentDefaults': {
    HIA_PUBLIC_CONTACT_DETAILS: defaults.HIA_PUBLIC_CONTACT_DETAILS,
  },
  '@/lib/shared/validation': { normalizeIndianContactPhone },
  '@/frontend/components/cms/VisualEditor': {
    CmsEditable: ({ children }) => children,
  },
  'lucide-react': {
    Building2: icon,
    MapPin: icon,
    Phone: phoneIcon,
    Mail: icon,
    Clock: icon,
  },
}).default;

function inspectTree(node, result = { texts: [], links: [], phoneRows: [] }, currentRow = null) {
  if (node === null || node === undefined || typeof node === 'boolean') return result;
  if (Array.isArray(node)) {
    for (const child of node) inspectTree(child, result, currentRow);
    return result;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    result.texts.push(String(node));
    return result;
  }
  if (!React.isValidElement(node)) return result;
  if (typeof node.type === 'function') {
    return inspectTree(node.type(node.props), result, currentRow);
  }
  if (node.type === 'li') {
    currentRow = { hasPhoneIcon: false, phoneLinks: [] };
    result.phoneRows.push(currentRow);
  }
  if (node.props['data-phone-icon'] === 'true' && currentRow) currentRow.hasPhoneIcon = true;
  if (node.type === 'a') {
    const link = { href: node.props.href, text: collectText(node.props.children) };
    result.links.push(link);
    if (link.href.startsWith('tel:') && currentRow) currentRow.phoneLinks.push(link);
  }
  return inspectTree(node.props.children, result, currentRow);
}

function collectText(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(collectText).join('');
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!React.isValidElement(node)) return '';
  if (typeof node.type === 'function') return collectText(node.type(node.props));
  return collectText(node.props.children);
}

async function render(locale) {
  activeLocale = locale;
  return inspectTree(await Footer());
}

async function run() {
  assert.equal(defaults.HIA_PUBLIC_CONTACT_DETAILS.email, 'hiaharohalli@gmail.com');
  assert.equal(defaults.HIA_PUBLIC_CONTACT_DETAILS.phone, '');
  assert.equal(defaults.CONTACT_PAGE_DEFAULTS.email, defaults.HIA_PUBLIC_CONTACT_DETAILS.email);
  assert.equal(defaults.CONTACT_PAGE_DEFAULTS.phone, '');

  const outputs = [];
  outputs.push(await render('en'));
  outputs.push(await render('kn'));
  outputs.push(await render('en'));

  for (const [index, locale] of ['en', 'kn', 'en'].entries()) {
    const { texts, links } = outputs[index];
    const rendered = texts.join(' ');
    assert.equal(rendered.includes('hiaharohalli@gmail.com'), true, `${locale} footer uses the approved email`);
    assert.equal(rendered.includes('info@harohalli-ia.org'), false, `${locale} footer excludes the outdated email`);
    assert.equal(rendered.includes('secretariat@hia.org'), false, `${locale} footer excludes the outdated email`);
    assert.equal(rendered.includes('2782 5000'), false, `${locale} footer excludes the outdated landline`);
    assert.equal(rendered.includes('98450 12345'), false, `${locale} footer excludes the outdated mobile`);
    const phoneRows = outputs[index].phoneRows.filter((row) => row.hasPhoneIcon);
    assert.equal(phoneRows.length, 1, `${locale} footer keeps the phone row and icon visible`);
    assert.equal(phoneRows[0].phoneLinks.length, 0, `${locale} footer leaves the phone row number-free`);
    assert.equal(links.some((link) => link.href.startsWith('tel:')), false, `${locale} footer has no phone link`);
    assert.equal(links.some((link) => link.href === 'mailto:hiaharohalli@gmail.com'), true);
    assert.equal(links.some((link) => link.href === 'mailto:info@harohalli-ia.org'), false);
    assert.equal(links.some((link) =>
      link.href === 'https://cms.example.test/approved-address' &&
      link.text === english.footer.administrativeAddress
    ), true, `${locale} footer preserves the approved CMS address and map link`);
    assert.equal(rendered.includes((locale === 'kn' ? kannada : english).footer.memberPortalLogin), true);
    assert.equal(rendered.includes((locale === 'kn' ? kannada : english).footer.quickNavigation), true);
    assert.equal(rendered.includes((locale === 'kn' ? kannada : english).footer.associationDescription), true);
    assert.equal(rendered.includes((locale === 'kn' ? kannada : english).footer.officeHours), true);
  }

  staleCmsContact.en.phone = '';
  staleCmsContact.kn.phone = '';
  for (const locale of ['en', 'kn']) {
    const { phoneRows } = await render(locale);
    const phoneRow = phoneRows.find((row) => row.hasPhoneIcon);
    assert.ok(phoneRow, `${locale} footer shows the phone icon when no number is configured`);
    assert.equal(phoneRow.phoneLinks.length, 0, `${locale} footer keeps the blank phone row without a link`);
  }

  const configuredPhones = {
    en: '080 1234 5678',
    kn: '+91 98765 43210',
  };
  for (const locale of ['en', 'kn']) {
    staleCmsContact[locale].phone = configuredPhones[locale];
    const { texts, phoneRows } = await render(locale);
    const phoneRow = phoneRows.find((row) => row.hasPhoneIcon);
    assert.ok(phoneRow, `${locale} footer keeps the phone icon beside configured content`);
    assert.equal(phoneRow.phoneLinks.length, 1, `${locale} footer renders the configured phone link`);
    assert.equal(phoneRow.phoneLinks[0].text, configuredPhones[locale]);
    assert.equal(texts.includes(configuredPhones[locale]), true);
  }

  assert.equal(english.footer.administrativeAddress, kannada.footer.administrativeAddress);
  assert.equal(english.footer.officeHours.includes('2nd Sat Holiday'), true);
  assert.equal(kannada.footer.officeHours.includes('2ನೇ ಶನಿವಾರ ರಜೆ'), true);
  assert.equal(english.footer.memberPortalLogin, 'Member Portal Login');
  assert.match(kannada.footer.memberPortalLogin, /ಸದಸ್ಯರ ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್/);
  console.log('footer-contact-test: passed (CMS stale values and en → kn → en switch).');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
