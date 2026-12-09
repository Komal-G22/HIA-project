const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
let currentUser = null;
let nextResourceId = 1;
let nextOpportunityId = 1;
let nextEventId = 1;
const queuedAfter = [];
const auditEvents = [];
const resourceRows = [];
const opportunityRows = [];
const eventRows = [
  {
    id: 'public-event',
    isPublicVisible: true,
    registrations: [
      {
        id: 'reg-a',
        company: { id: 'company-a', name: 'Company A' },
        participants: [{ id: 'p-a', fullName: 'Private Person', email: 'private@example.test' }],
      },
      {
        id: 'reg-b',
        company: { id: 'company-b', name: 'Company B' },
        participants: [{ id: 'p-b', fullName: 'Other Person', email: 'other@example.test' }],
      },
    ],
  },
];

const prisma = {
  resource: {
    async findMany() {
      return resourceRows;
    },
    async create({ data }) {
      const resource = { id: `resource-${nextResourceId++}`, ...data };
      resourceRows.push(resource);
      return resource;
    },
    async update({ where, data }) {
      const index = resourceRows.findIndex((item) => item.id === where.id);
      if (index < 0) throw new Error('Resource not found');
      resourceRows[index] = { ...resourceRows[index], ...data };
      return resourceRows[index];
    },
    async delete({ where }) {
      const index = resourceRows.findIndex((item) => item.id === where.id);
      if (index >= 0) resourceRows.splice(index, 1);
    },
  },
  opportunity: {
    async findMany({ where }) {
      return where.status ? opportunityRows.filter((item) => item.status === where.status) : opportunityRows;
    },
    async findUnique({ where }) {
      return opportunityRows.find((item) => item.id === where.id) || null;
    },
    async create({ data }) {
      const opportunity = {
        id: `opportunity-${nextOpportunityId++}`,
        ...data,
        company: { id: data.companyId, name: 'HIA Member Company' },
      };
      opportunityRows.push(opportunity);
      return opportunity;
    },
    async update({ where, data }) {
      const index = opportunityRows.findIndex((item) => item.id === where.id);
      if (index < 0) throw new Error('Opportunity not found');
      opportunityRows[index] = { ...opportunityRows[index], ...data };
      return opportunityRows[index];
    },
  },
  company: {
    async findMany() {
      return [{ id: 'company-a', name: 'HIA Member Company' }];
    },
    async findFirst({ where }) {
      return where.id === 'company-a' ? { id: where.id } : null;
    },
  },
  event: {
    async findMany({ where }) {
      return where.AND.some((entry) => entry.isPublicVisible)
        ? eventRows.filter((event) => event.isPublicVisible)
        : eventRows;
    },
    async create({ data }) {
      const event = { id: `event-${nextEventId++}`, ...data };
      eventRows.push(event);
      return event;
    },
    async update({ where, data }) {
      const event = eventRows.find((item) => item.id === where.id);
      if (!event) throw new Error('Event not found');
      Object.assign(event, data);
      return event;
    },
    async findFirst() {
      return null;
    },
    async delete() {},
  },
  auditLog: {
    async create({ data }) {
      auditEvents.push(data);
    },
  },
};

const dependencies = {
  'next/server': {
    NextResponse: {
      json(body, init = {}) {
        return { body, status: init.status || 200 };
      },
    },
    after(callback) {
      queuedAfter.push(callback);
    },
  },
  '@/backend/db': { __esModule: true, default: prisma },
  '@/backend/auth': { getCurrentUser: async () => currentUser },
  '@/backend/services/translationService': {
    async pretranslateContent() {},
  },
  '@/backend/utils/logger': {
    async logAuditEvent(event) {
      auditEvents.push(event);
    },
  },
};

function loadRoute(relativePath) {
  const sourcePath = path.join(root, relativePath);
  const compiled = ts.transpile(fs.readFileSync(sourcePath, 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  });
  const routeModule = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: routeModule.exports,
    module: routeModule,
    require(specifier) {
      if (!(specifier in dependencies)) throw new Error(`Unexpected dependency: ${specifier}`);
      return dependencies[specifier];
    },
    console,
    Promise,
    Object,
    Array,
    Date,
    Number,
    String,
    URL,
    JSON,
  });
  return routeModule.exports;
}

const resourcesRoute = loadRoute('src/app/api/resources/route.ts');
const resourceItemRoute = loadRoute('src/app/api/resources/[id]/route.ts');
const opportunitiesRoute = loadRoute('src/app/api/opportunities/route.ts');
const opportunityItemRoute = loadRoute('src/app/api/opportunities/[id]/route.ts');
const eventsRoute = loadRoute('src/app/api/events/route.ts');

function request(pathname, body, method) {
  return new Request(`http://localhost${pathname}`, {
    method: method || (body === undefined ? 'GET' : 'POST'),
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function run() {
  let response = await resourcesRoute.GET(request('/api/resources?admin=true'));
  assert.equal(response.status, 403, 'Resource management list is admin-only');
  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  response = await resourcesRoute.GET(request('/api/resources?admin=true'));
  assert.equal(response.status, 200, 'Administrator can list resources');

  currentUser = null;
  response = await resourcesRoute.POST(request('/api/resources', { title: 'Guide', category: 'Guides' }));
  assert.equal(response.status, 403, 'Resource creation remains admin-only');
  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  response = await resourcesRoute.POST(request('/api/resources', {
    title: 'Guide',
    category: 'Guides',
    fileUrl: 'javascript:alert(1)',
  }));
  assert.equal(response.status, 400, 'Resource creation rejects executable file URLs');
  response = await resourcesRoute.POST(request('/api/resources', {
    title: 'Guide',
    category: 'Guides',
    fileUrl: '/documents/guide.pdf',
    isMemberOnly: true,
  }));
  assert.equal(response.status, 200, 'Administrator can create a resource using a safe path');
  assert.equal(response.body.resource.isMemberOnly, true, 'Resource access level is persisted');
  response = await resourceItemRoute.PATCH(
    request('/api/resources/resource-1', { title: 'Updated guide' }, 'PATCH'),
    { params: Promise.resolve({ id: 'resource-1' }) }
  );
  assert.equal(response.status, 200, 'Administrator can update a resource');
  assert.equal(resourceRows[0].title, 'Updated guide', 'Resource updates persist');

  currentUser = null;
  response = await opportunitiesRoute.GET(request('/api/opportunities?admin=true'));
  assert.equal(response.status, 403, 'Opportunity management list is admin-only');
  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  response = await opportunitiesRoute.POST(request('/api/opportunities', {
    title: 'Engineer',
    companyId: 'company-a',
    description: 'Industrial engineering role',
    applicationDeadline: '2027-01-01',
    status: 'PUBLISHED',
  }));
  assert.equal(response.status, 200, 'Administrator can create an opportunity');
  response = await opportunitiesRoute.GET(request('/api/opportunities?admin=true'));
  assert.equal(response.status, 200, 'Administrator can view all opportunity statuses');
  assert.equal(response.body.companies.length, 1, 'Admin opportunity editor receives company choices');
  currentUser = null;
  response = await opportunityItemRoute.PATCH(
    request('/api/opportunities/opportunity-1', { status: 'CLOSED' }, 'PATCH'),
    { params: Promise.resolve({ id: 'opportunity-1' }) }
  );
  assert.equal(response.status, 403, 'Opportunity updates remain admin-only');
  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  response = await opportunityItemRoute.PATCH(
    request('/api/opportunities/opportunity-1', { status: 'CLOSED' }, 'PATCH'),
    { params: Promise.resolve({ id: 'opportunity-1' }) }
  );
  assert.equal(response.status, 200, 'Administrator can update opportunity status');
  assert.equal(opportunityRows[0].status, 'CLOSED', 'Opportunity status update persists');

  currentUser = null;
  response = await eventsRoute.GET(request('/api/events'));
  assert.equal(response.status, 200, 'Public event list remains available');
  const publicEvent = response.body.events[0];
  assert.equal(publicEvent.registrations.length, 2, 'Public event registration totals remain available');
  assert.equal(publicEvent.registrations[0].participants[0].email, undefined, 'Public event listing omits attendee email');
  assert.equal(publicEvent.registrations[0].company, undefined, 'Public event listing omits company registration data');

  currentUser = { role: 'MEMBER', companyId: 'company-a' };
  response = await eventsRoute.GET(request('/api/events'));
  assert.equal(response.body.events[0].registrations.length, 1, 'Member event list is limited to their company registrations');
  assert.equal(response.body.events[0].registrations[0].participants[0].email, 'private@example.test', 'Member can see their company attendee details');

  currentUser = null;
  response = await eventsRoute.GET(request('/api/events?admin=true'));
  assert.equal(response.status, 403, 'Private event roster list is admin-only');
  currentUser = { role: 'ADMIN', email: 'admin@example.test' };
  response = await eventsRoute.GET(request('/api/events?admin=true'));
  assert.equal(response.status, 200, 'Administrator can view protected event rosters');

  for (const relativePath of [
    'src/app/(dashboard)/admin/resources/page.tsx',
    'src/app/(dashboard)/admin/opportunities/page.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(root, relativePath)), `${relativePath} admin page exists`);
  }
  const sidebar = fs.readFileSync(path.join(root, 'frontend/components/admin/AdminSidebar.tsx'), 'utf8');
  assert.match(sidebar, /href: '\/admin\/resources'/, 'Sidebar links to resource management');
  assert.match(sidebar, /href: '\/admin\/opportunities'/, 'Sidebar links to opportunities management');

  console.log('Admin content management: 27 checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
