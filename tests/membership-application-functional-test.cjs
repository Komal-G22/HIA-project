const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function compile(relativePath, imports, globals = {}) {
  const output = ts.transpile(read(relativePath), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
  const module = { exports: {} };
  const localRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
      return imports[specifier];
    }
    throw new Error(`Unexpected dependency in ${relativePath}: ${specifier}`);
  };
  new Function('require', 'module', 'exports', ...Object.keys(globals), output)(
    localRequire,
    module,
    module.exports,
    ...Object.values(globals)
  );
  return module.exports;
}

const pdfBytes = new TextEncoder().encode('%PDF-1.7\nValid test PDF');
let blobMetadata = { size: pdfBytes.length, contentType: 'application/pdf' };
let blobBytes = pdfBytes;
const blobCalls = [];
const prismaCalls = [];
const prisma = {
  membershipApplication: {
    async count() {
      return 3;
    },
    async create({ data }) {
      prismaCalls.push({ model: 'application', data });
      return { id: 'application-test', referenceNo: data.referenceNo };
    },
  },
  notification: {
    async create({ data }) {
      prismaCalls.push({ model: 'notification', data });
    },
  },
  auditLog: {
    async create({ data }) {
      prismaCalls.push({ model: 'auditLog', data });
    },
  },
};
const responseApi = {
  json(body, init = {}) {
    return new Response(JSON.stringify(body), {
      status: init.status || 200,
      headers: { 'content-type': 'application/json' },
    });
  },
};
const sharedValidation = compile('lib/shared/validation.ts', {});

const route = compile(
  'src/app/api/applications/route.ts',
  {
    '@vercel/blob': {
      async head(url, options) {
        blobCalls.push({ action: 'head', url, options });
        return blobMetadata;
      },
      async get(url, options) {
        blobCalls.push({ action: 'get', url, options });
        return { statusCode: 200, stream: new Blob([blobBytes]).stream() };
      },
    },
    'next/server': { NextResponse: responseApi },
    '@/backend/db': { __esModule: true, default: prisma },
    '@/backend/auth': { async getCurrentUser() { return null; } },
    '@/backend/services/privateBlobStorage': {
      getPrivateBlobToken: () => 'private-test-token',
      isMembershipDocumentBlobUrl: (url) =>
        typeof url === 'string' &&
        url.startsWith('https://private.blob.vercel-storage.com/hia-membership-documents/'),
    },
    '@/backend/services/applicationAccess': {
      getAdminAccessDenial: () => ({ status: 401, error: 'Authentication required.' }),
    },
    '@/lib/shared/validation': sharedValidation,
  },
  { Request, Response, URL, Uint8Array, TextEncoder, Blob, console }
);

const documentTypes = [
  'COMPANY_REGISTRATION',
  'GST_CERTIFICATE',
  'REP_ID_PROOF',
  'COMPANY_PROFILE',
];

function validBody() {
  return {
    companyName: 'Example Manufacturing Ltd',
    companyAddress: 'Plot 84, Phase 2, KIADB Harohalli, Ramanagara',
    industryType: 'Manufacturing & Heavy Machinery',
    registrationDetails: 'CIN-U28100KA2024PTC123456',
    gstin: '',
    representativeName: 'Suresh Gowda',
    representativeDesignation: 'Managing Director',
    email: 'contact@example.invalid',
    phone: '9876543210',
    businessDescription: 'Manufactures precision industrial components.',
    termsAccepted: true,
    documents: documentTypes.map((docType) => ({
      docType,
      fileName: `${docType}.pdf`,
      fileUrl: `https://private.blob.vercel-storage.com/hia-membership-documents/${docType}.pdf`,
      fileSize: pdfBytes.length,
    })),
  };
}

async function post(body) {
  return route.POST(new Request('https://hia.local/api/applications', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

async function expectBadRequest(body, description) {
  const response = await post(body);
  assert.equal(response.status, 400, description);
}

async function run() {
  const empty = await post({});
  assert.equal(empty.status, 400, 'Submitting an empty application is rejected');

  const noDocuments = validBody();
  noDocuments.documents = [];
  await expectBadRequest(noDocuments, 'All four mandatory documents are required');

  for (const omittedType of documentTypes) {
    const body = validBody();
    body.documents = body.documents.filter((document) => document.docType !== omittedType);
    await expectBadRequest(body, `${omittedType} cannot be omitted`);
  }

  const termsNotAccepted = validBody();
  termsNotAccepted.termsAccepted = false;
  await expectBadRequest(termsNotAccepted, 'Unaccepted membership terms are rejected');

  const invalidEmail = validBody();
  invalidEmail.email = 'not-an-email';
  await expectBadRequest(invalidEmail, 'Invalid email is rejected');

  const invalidMobile = validBody();
  invalidMobile.phone = '12345';
  await expectBadRequest(invalidMobile, 'Invalid mobile number is rejected');

  blobMetadata = { size: pdfBytes.length, contentType: 'text/plain' };
  await expectBadRequest(validBody(), 'Unsupported uploaded content type is rejected');

  blobMetadata = { size: 5 * 1024 * 1024 + 1, contentType: 'application/pdf' };
  await expectBadRequest(validBody(), 'Oversized uploaded document is rejected');

  blobMetadata = { size: pdfBytes.length, contentType: 'application/pdf' };
  blobBytes = new TextEncoder().encode('not a PDF');
  await expectBadRequest(validBody(), 'Content that does not match the declared file type is rejected');

  blobBytes = pdfBytes;
  const publicStorageDocument = validBody();
  publicStorageDocument.documents[0].fileUrl =
    'https://public.blob.vercel-storage.com/hia-membership-documents/public.pdf';
  await expectBadRequest(publicStorageDocument, 'Public Blob URLs are rejected for private documents');

  blobCalls.length = 0;
  prismaCalls.length = 0;
  const success = await post(validBody());
  assert.equal(success.status, 200, 'A complete valid application is accepted');
  const successBody = await success.json();
  assert.equal(successBody.success, true);
  assert.equal(successBody.referenceNo, 'APP-2026-1053');
  assert.equal(blobCalls.filter((call) => call.action === 'head').length, 4);
  assert(blobCalls.every((call) => call.options.token === 'private-test-token'));
  assert(blobCalls.filter((call) => call.action === 'get').every((call) => call.options.access === 'private'));
  assert.equal(prismaCalls.filter((call) => call.model === 'application').length, 1);
  assert.equal(prismaCalls.filter((call) => call.model === 'notification').length, 1);
  assert.equal(prismaCalls.filter((call) => call.model === 'auditLog').length, 1);

  const form = read('src/app/[locale]/(public)/join/page.tsx');
  const english = JSON.parse(read('messages/en.json')).validation;
  const kannada = JSON.parse(read('messages/kn.json')).validation;
  assert.match(form, /<form noValidate onSubmit=\{handleSubmit\}/, 'React validation handles submit rather than native browser blocking');
  assert.match(form, /role="dialog"[\s\S]*aria-modal="true"/, 'Validation summary is an accessible modal');
  assert.match(form, /validationItems\.map/, 'Popup lists each detected validation issue');
  assert.match(form, /scrollIntoView\(\{ behavior: 'smooth', block: 'center' \}\)/, 'Review action scrolls to the first invalid field');
  assert.match(form, /element\.focus\(\{ preventScroll: true \}\)/, 'Review action focuses the first invalid field');
  assert.match(form, /setter\(file\)/, 'Valid file selection is retained in component state');
  assert.match(form, /getText\(docCompanyReg \? 'replaceFile' : 'chooseFile'\)/, 'Selected documents can be replaced');
  for (const fieldId of [
    'companyName', 'companyAddress', 'industryType', 'representativeName',
    'representativeDesignation', 'email', 'phone', 'gstin', 'termsAccepted',
    'companyRegistration', 'gstCertificate', 'representativeId', 'companyProfile',
  ]) {
    assert(form.includes(`id="${fieldId}"`), `Review target exists: ${fieldId}`);
  }
  for (const key of [
    'validationSummaryTitle', 'validationSummaryDescription', 'reviewAndCorrect',
    'requiredDocument', 'invalidDocument', 'applicationSubmitted',
  ]) {
    assert(english[key] && kannada[key], `English and Kannada message exists: ${key}`);
    assert.notEqual(english[key], kannada[key], `Validation message is localized: ${key}`);
  }

  const ids = [...form.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'Form and error target IDs are unique');
  console.log('Membership application tests passed (mocked Blob and Prisma; no external services).');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
