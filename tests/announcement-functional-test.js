const { loadEnvConfig } = require('@next/env');
loadEnvConfig(process.cwd());

const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();
const BASE_URL = 'http://localhost:3000';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

async function runAnnouncementTests() {
  console.log('================================================================');
  console.log('   HIA ANNOUNCEMENTS & TICKER LIVE FUNCTIONAL TEST SUITE');
  console.log('================================================================\n');

  let testAdminUser = null;
  let testMemberUser = null;
  let adminCookie = '';
  let memberCookie = '';
  let createdAnnouncementId = null;

  try {
    // --- SETUP: Create temporary test admin & member users ---
    const timestamp = Date.now();
    testAdminUser = await prisma.user.create({
      data: {
        email: `test_admin_${timestamp}@hia-test.org`,
        name: 'Test Administrator',
        passwordHash: 'dummy_hash',
        role: 'ADMIN',
      },
    });

    testMemberUser = await prisma.user.create({
      data: {
        email: `test_member_${timestamp}@hia-test.org`,
        name: 'Test Member',
        passwordHash: 'dummy_hash',
        role: 'MEMBER',
      },
    });

    const jwtSecret = process.env.JWT_SECRET;
    const adminToken = jwt.sign({ sub: testAdminUser.id }, jwtSecret, { expiresIn: 3600, algorithm: 'HS256' });
    const memberToken = jwt.sign({ sub: testMemberUser.id }, jwtSecret, { expiresIn: 3600, algorithm: 'HS256' });

    adminCookie = `hia_session=${adminToken}`;
    memberCookie = `hia_session=${memberToken}`;

    // ================================================================
    // 1. AUTHORIZATION TESTS
    // ================================================================
    console.log('--- 1. Testing Authorization & Access Control ---');

    // 1.1 Unauthenticated POST
    const unauthPostRes = await fetch(`${BASE_URL}/api/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized Test', content: 'Should fail' }),
    });
    assert(unauthPostRes.status === 403, 'Unauthenticated POST /api/announcements is blocked with HTTP 403');

    // 1.2 Member (non-admin) POST
    const memberPostRes = await fetch(`${BASE_URL}/api/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: memberCookie },
      body: JSON.stringify({ title: 'Member Test', content: 'Should fail' }),
    });
    assert(memberPostRes.status === 403, 'Non-admin member POST /api/announcements is blocked with HTTP 403');

    // 1.3 Unauthenticated PATCH
    const unauthPatchRes = await fetch(`${BASE_URL}/api/announcements/dummy-id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized Patch' }),
    });
    assert(unauthPatchRes.status === 403, 'Unauthenticated PATCH /api/announcements/[id] is blocked with HTTP 403');

    // 1.4 Unauthenticated DELETE
    const unauthDeleteRes = await fetch(`${BASE_URL}/api/announcements/dummy-id`, {
      method: 'DELETE',
    });
    assert(unauthDeleteRes.status === 403, 'Unauthenticated DELETE /api/announcements/[id] is blocked with HTTP 403');

    // ================================================================
    // 2. CREATION TEST (ADMIN)
    // ================================================================
    console.log('\n--- 2. Testing Announcement Creation ---');

    const newAnnouncementTitle = `BESCOM Scheduled Grid Maintenance Phase ${timestamp}`;
    const newAnnouncementContent = `Substation feeder testing from 10:00 AM to 02:00 PM for Harohalli Industrial Zone Phase 2. Ref #${timestamp}`;

    const createRes = await fetch(`${BASE_URL}/api/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: newAnnouncementTitle,
        content: newAnnouncementContent,
        priority: 'URGENT',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    });

    assert(createRes.status === 200, 'Admin POST /api/announcements responds with HTTP 200');
    const createData = await createRes.json();
    assert(createData.success === true, 'Admin POST response indicates success: true');
    assert(createData.announcement && createData.announcement.id, 'Created announcement has a valid generated ID');
    assert(createData.announcement.priority === 'URGENT', 'Created announcement stores priority as URGENT');

    createdAnnouncementId = createData.announcement.id;

    // ================================================================
    // 3. RETRIEVAL TESTS
    // ================================================================
    console.log('\n--- 3. Testing Announcement Retrieval ---');

    // 3.1 Public GET /api/announcements
    const listRes = await fetch(`${BASE_URL}/api/announcements`);
    assert(listRes.status === 200, 'Public GET /api/announcements responds with HTTP 200');
    const listData = await listRes.json();
    assert(Array.isArray(listData.announcements), 'Response contains announcements array');
    const foundInList = listData.announcements.some((a) => a.id === createdAnnouncementId);
    assert(foundInList, 'Public list contains newly created announcement');

    // 3.2 Individual GET /api/announcements/[id] (Public GET of active announcement)
    const singleRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`);
    assert(singleRes.status === 200, 'Public GET of active announcement responds with HTTP 200');
    const singleData = await singleRes.json();
    assert(singleData.announcement && singleData.announcement.title === newAnnouncementTitle, 'Public GET returns exact active announcement');

    // 3.3 Admin GET with ?all=true
    const allRes = await fetch(`${BASE_URL}/api/announcements?all=true`, {
      headers: { Cookie: adminCookie },
    });
    assert(allRes.status === 200, 'Admin GET /api/announcements?all=true responds with HTTP 200');
    const allData = await allRes.json();
    assert(allData.announcements.some((a) => a.id === createdAnnouncementId), 'Admin all list contains announcement');

    // ================================================================
    // 4. HOMEPAGE TICKER DISPLAY & PRIORITY STYLING TEST
    // ================================================================
    console.log('\n--- 4. Testing Homepage Announcement Ticker Display ---');

    const homeRes = await fetch(`${BASE_URL}/`);
    assert(homeRes.status === 200, 'Homepage responds with HTTP 200');
    const homeHtml = await homeRes.text();

    assert(homeHtml.includes(newAnnouncementTitle), 'Homepage HTML renders the live announcement title');
    assert(homeHtml.includes('Urgent Notice') || homeHtml.includes('bg-red-50'), 'Homepage renders Urgent Notice priority styling');
    assert(homeHtml.includes('animate-pulse'), 'Homepage renders pulse animation for urgent notices');

    // ================================================================
    // 5. EDITING TEST (PATCH)
    // ================================================================
    console.log('\n--- 5. Testing Announcement Editing (PATCH) ---');

    const updatedTitle = `UPDATED: BESCOM Grid Maintenance Complete Phase ${timestamp}`;
    const updatedContent = `Power restored successfully across Phase 2. Normal operations resumed.`;

    const editRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: updatedTitle,
        content: updatedContent,
        priority: 'HIGH',
      }),
    });

    assert(editRes.status === 200, 'Admin PATCH /api/announcements/[id] responds with HTTP 200');
    const editData = await editRes.json();
    assert(editData.success === true, 'PATCH response indicates success: true');
    assert(editData.announcement.title === updatedTitle, 'PATCH updated announcement title successfully');
    assert(editData.announcement.priority === 'HIGH', 'PATCH updated priority to HIGH');

    // 5.2 Toggle isActive to false
    const toggleRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ isActive: false }),
    });
    assert(toggleRes.status === 200, 'PATCH toggles isActive to false with HTTP 200');

    // 5.3 Inactive Announcement Access Control Tests
    console.log('\n--- 5.1 Inactive Announcement Access Control Tests ---');

    // 5.3.1 Unauthenticated GET of inactive announcement
    const unauthInactiveRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`);
    assert(unauthInactiveRes.status === 404, 'Unauthenticated GET of inactive announcement returns HTTP 404');
    const unauthInactiveData = await unauthInactiveRes.json();
    assert(unauthInactiveData.error === 'Not found', 'Unauthenticated response returns generic Not found error');
    assert(unauthInactiveData.announcement === undefined, 'No inactive announcement details exposed in unauthenticated error');

    // 5.3.2 Non-admin (member) GET of inactive announcement
    const memberInactiveRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`, {
      headers: { Cookie: memberCookie },
    });
    assert(memberInactiveRes.status === 404, 'Non-admin member GET of inactive announcement returns HTTP 404');
    const memberInactiveData = await memberInactiveRes.json();
    assert(memberInactiveData.error === 'Not found', 'Non-admin member response returns generic Not found error');
    assert(memberInactiveData.announcement === undefined, 'No inactive announcement details exposed in non-admin error');

    // 5.3.3 Authenticated ADMIN GET of inactive announcement
    const adminInactiveRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`, {
      headers: { Cookie: adminCookie },
    });
    assert(adminInactiveRes.status === 200, 'Authenticated ADMIN GET of inactive announcement returns HTTP 200');
    const adminInactiveData = await adminInactiveRes.json();
    assert(adminInactiveData.announcement && adminInactiveData.announcement.id === createdAnnouncementId, 'ADMIN receives full inactive announcement object');
    assert(adminInactiveData.announcement.isActive === false, 'ADMIN verifies announcement isActive is false');

    // Verify public list now excludes inactive announcement
    const publicListAfterToggle = await (await fetch(`${BASE_URL}/api/announcements`)).json();
    const foundInPublic = publicListAfterToggle.announcements.some((a) => a.id === createdAnnouncementId);
    assert(!foundInPublic, 'Public list correctly excludes inactive announcement');

    // Verify admin ?all=true STILL includes inactive announcement
    const adminListAfterToggle = await (await fetch(`${BASE_URL}/api/announcements?all=true`, {
      headers: { Cookie: adminCookie },
    })).json();
    const foundInAdminAll = adminListAfterToggle.announcements.some((a) => a.id === createdAnnouncementId);
    assert(foundInAdminAll, 'Admin list with ?all=true still includes inactive announcement for management');

    // ================================================================
    // 6. MULTILINGUAL TRANSLATION & CACHING TEST
    // ================================================================
    console.log('\n--- 6. Testing Multilingual AI Translation & Caching ---');

    const transKeyTitle = `announcement:${createdAnnouncementId}:title`;
    const transKeyContent = `announcement:${createdAnnouncementId}:content`;

    // Request Kannada translation via /api/translate
    const translateRes = await fetch(`${BASE_URL}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: 'kn',
        items: [
          { key: transKeyTitle, text: updatedTitle },
          { key: transKeyContent, text: updatedContent },
        ],
      }),
    });

    assert(translateRes.status === 200, 'Translation API responds with HTTP 200 for announcement content');
    const transData = await translateRes.json();
    assert(transData.translations && transData.translations[transKeyTitle], 'Translation returns translated title');

    // Verify translation cached in Neon PostgreSQL
    const cachedRow = await prisma.translation.findUnique({
      where: {
        key_language: {
          key: transKeyTitle,
          language: 'kn',
        },
      },
    });
    assert(cachedRow !== null, 'Translation is persisted in Neon PostgreSQL Translation table');

    // ================================================================
    // 7. DELETION TEST & TRANSLATION CACHE CLEANUP
    // ================================================================
    console.log('\n--- 7. Testing Announcement Deletion & Translation Cleanup ---');

    const deleteRes = await fetch(`${BASE_URL}/api/announcements/${createdAnnouncementId}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });

    assert(deleteRes.status === 200, 'Admin DELETE /api/announcements/[id] responds with HTTP 200');
    const deleteData = await deleteRes.json();
    assert(deleteData.success === true, 'DELETE response indicates success: true');

    // Verify record removed from DB
    const checkDeleted = await prisma.announcement.findUnique({ where: { id: createdAnnouncementId } });
    assert(checkDeleted === null, 'Announcement record confirmed deleted from Neon database');

    // Verify associated translations cleaned up
    const remainingTrans = await prisma.translation.findMany({
      where: {
        key: { startsWith: `announcement:${createdAnnouncementId}:` },
      },
    });
    assert(remainingTrans.length === 0, 'Associated translation cache rows cleanly removed (deleteEntityTranslations)');

    // ================================================================
    // 8. DATABASE INTEGRITY & CLEANUP
    // ================================================================
    console.log('\n--- 8. Verifying Production Neon Database Integrity ---');

    const finalCount = await prisma.translation.count();
    assert(finalCount >= 143, `Neon PostgreSQL translation cache intact (count: ${finalCount} >= 143 baseline)`);

  } catch (err) {
    console.error('[TEST ERROR]', err);
    assert(false, `Unexpected test exception: ${err.message}`);
  } finally {
    // Safely delete test users
    if (testAdminUser) {
      await prisma.user.delete({ where: { id: testAdminUser.id } }).catch(() => {});
    }
    if (testMemberUser) {
      await prisma.user.delete({ where: { id: testMemberUser.id } }).catch(() => {});
    }
    // Clean up any stray test announcement if failed mid-test
    if (createdAnnouncementId) {
      await prisma.announcement.delete({ where: { id: createdAnnouncementId } }).catch(() => {});
    }
    await prisma.$disconnect();
  }

  console.log('\n================================================================');
  console.log(`ANNOUNCEMENT TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed === 0) {
    console.log('\nALL ANNOUNCEMENT FUNCTIONAL TESTS PASSED PERFECTLY!\n');
    process.exit(0);
  } else {
    console.error(`\nFAILED ${failed} TESTS. PLEASE REVIEW ABOVE.\n`);
    process.exit(1);
  }
}

runAnnouncementTests();
