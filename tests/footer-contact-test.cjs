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
  '@/frontend/components/cms/VisualEditor': {
    CmsEditable: ({ children }) => children,
  },
  'lucide-react': {
    Building2: icon,
    MapPin: icon,
    Phone: icon,
    Mail: icon,
    Clock: icon,
  },
}).default;

function inspectTree(node, texts = [], links = []) {
  if (node === null || node === undefined || typeof node === 'boolean') return { texts, links };
  if (Array.isArray(node)) {
    for (const child of node) inspectTree(child, texts, links);
    return { texts, links };
  }
  if (typeof node === 'string' || typeof node === 'number') {
    texts.push(String(node));
    return { texts, links };
  }
  if (!React.isValidElement(node)) return { texts, links };
  if (typeof node.type === 'function') {
    return inspectTree(node.type(node.props), texts, links);
  }
  if (node.type === 'a') {
    links.push({ href: node.props.href, text: collectText(node.props.children) });
  }
  return inspectTree(node.props.children, texts, links);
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
    assert.equal(links.some((link) => link.href.startsWith('tel:')), false, `${locale} footer has no phone information`);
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
