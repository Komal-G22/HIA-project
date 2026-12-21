const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const root = path.join(__dirname, '..');

function compile(relativePath, dependencies) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const output = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  });
  const loaded = { exports: {} };
  vm.runInNewContext(output, {
    exports: loaded.exports,
    module: loaded,
    require(specifier) {
      if (specifier in dependencies) return dependencies[specifier];
      return require(specifier);
    },
    console,
    Promise,
    Object,
    Array,
    JSON,
    Set,
    Map,
  });
  return loaded.exports;
}

const visualFields = compile('lib/cms/visualEdit.ts', {});
assert.equal(visualFields.isAllowedCmsVisualPath('contact_details', ['email']), true);
assert.equal(visualFields.isAllowedCmsVisualPath('contact_details', ['kn', 'phone']), true);
assert.equal(visualFields.isAllowedCmsVisualPath('about_cms', ['history', 'heading']), true);
assert.equal(
  visualFields.isAllowedCmsVisualPath('office_bearers_2026_2028', [
    'officeBearers',
    { recordId: 'bearer-db-id' },
    'name',
  ]),
  true
);
assert.equal(visualFields.isAllowedCmsVisualPath('contact_details', ['__proto__']), false);
assert.equal(visualFields.isAllowedCmsVisualPath('contact_details', ['cards', '0', 'title']), false);
assert.equal(visualFields.isAllowedCmsVisualPath('unapproved-key', ['heading']), false);

const localizations = { en: { phone: '+91 9876543210' }, kn: { phone: '+91 9876543211' } };
const editedLocalization = visualFields.setCmsVisualValue(localizations, ['en', 'phone'], '');
assert.equal(editedLocalization.en.phone, '');
assert.equal(editedLocalization.kn.phone, '+91 9876543211');
const officeBearers = {
  officeBearers: [
    { id: 'bearer-db-id', name: 'Old name' },
    { id: 'another-id', name: 'Unchanged' },
  ],
};
const editedBearer = visualFields.setCmsVisualValue(
  officeBearers,
  ['officeBearers', { recordId: 'bearer-db-id' }, 'name'],
  'Updated name'
);
assert.equal(editedBearer.officeBearers[0].name, 'Updated name');
assert.equal(editedBearer.officeBearers[1].name, 'Unchanged');

const icon = () => React.createElement('i');
const visualUi = compile('frontend/components/cms/VisualEditor.tsx', {
  react: React,
  'react/jsx-runtime': require('react/jsx-runtime'),
  'lucide-react': { Pencil: icon, Save: icon, X: icon },
  'next/navigation': { usePathname: () => '/' },
});
const publicMarkup = renderToStaticMarkup(
  React.createElement(
    visualUi.CmsEditable,
    {
      target: { kind: 'siteContent', key: 'contact_details', path: ['email'] },
      value: 'public@example.test',
      label: 'contact email',
      children: 'public@example.test',
    }
  )
);
assert.match(publicMarkup, /public@example\.test/);
assert.doesNotMatch(publicMarkup, /aria-label="Edit contact email"/);
assert.doesNotMatch(publicMarkup, /data-cms-key/);

let currentUser = null;
const adminApi = compile('src/app/api/admin/visual-editor/route.ts', {
  'next/server': {
    NextResponse: {
      json(body, init = {}) {
        return { body, status: init.status || 200, headers: init.headers || {} };
      },
    },
  },
  '@/backend/auth': { getCurrentUser: async () => currentUser },
});

async function run() {
  let response = await adminApi.GET();
  assert.equal(response.status, 403, 'Public visitors cannot enable visual editing');
  assert.equal(response.headers['Cache-Control'], 'private, no-store');
  currentUser = { role: 'MEMBER' };
  response = await adminApi.GET();
  assert.equal(response.status, 403, 'Non-admin members cannot enable visual editing');
  currentUser = { role: 'ADMIN' };
  response = await adminApi.GET();
  assert.equal(response.status, 200);
  assert.equal(response.body.enabled, true);

  console.log('Visual editing: stable targets, public visibility, and server authorization passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
