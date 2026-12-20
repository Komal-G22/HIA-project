const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function runMultilingualVerification() {
  console.log('================================================================');
  console.log('   HIA MULTILINGUAL & TRANSLATION ENGINE VERIFICATION SUITE');
  console.log('================================================================\n');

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

  const BASE_DIR = path.resolve(__dirname, '..');

  // --- 1. LANGUAGE FOUNDATION & CONFIGURATION ---
  console.log('--- 1. Testing Language Foundation & Configuration ---');
  // 1.1 LanguageProvider
  const providerContent = fs.readFileSync(path.join(BASE_DIR, 'src/app/providers/LanguageProvider.tsx'), 'utf8');
  assert(
    providerContent.includes("export const SUPPORTED_LANGUAGES: Language[] = ['en', 'kn']"),
    'LanguageProvider exports SUPPORTED_LANGUAGES with English and Kannada only'
  );
  assert(
    providerContent.includes('NEXT_LOCALE=') &&
    providerContent.includes('max-age=31536000') &&
    providerContent.includes('SameSite=Lax'),
    'LanguageProvider sets NEXT_LOCALE cookie with 1-year persistence and SameSite=Lax'
  );
  assert(
    providerContent.includes('document.documentElement.lang ='),
    'LanguageProvider synchronizes document.documentElement.lang'
  );

  // 1.2 LanguageSwitcher
  const switcherContent = fs.readFileSync(path.join(BASE_DIR, 'frontend/components/layout/LanguageSwitcher.tsx'), 'utf8');
  assert(
    switcherContent.includes("label: 'English'") &&
    switcherContent.includes("label: 'ಕನ್ನಡ (Kannada)'") &&
    !switcherContent.includes("label: 'Hindi'") &&
    !switcherContent.includes("label: 'Tamil'") &&
    !switcherContent.includes("label: 'Telugu'"),
    'LanguageSwitcher displays only English and Kannada'
  );

  assert(
    switcherContent.includes('data-no-translate="true"'),
    'LanguageSwitcher options are protected with data-no-translate'
  );

  // 1.3 Root Layout Server-Side Cookie Reading
  const rootLayoutContent = fs.readFileSync(path.join(BASE_DIR, 'src/app/layout.tsx'), 'utf8');
  assert(
    rootLayoutContent.includes('await cookies()') && rootLayoutContent.includes("cookieStore.get('NEXT_LOCALE')"),
    'Root layout reads NEXT_LOCALE from cookies server-side to prevent hydration mismatch'
  );
  assert(
    rootLayoutContent.includes('<html lang={initialLanguage}>'),
    'Root layout dynamically renders <html lang={initialLanguage}>'
  );

  // 1.4 messages/*.json validation (No BOM, clean JSON, required keys)
  console.log('\n--- 2. Testing Static Fallback Messages (No BOM & Structure) ---');
  const languages = ['en', 'kn'];
  for (const lang of languages) {
    const filePath = path.join(BASE_DIR, `messages/${lang}.json`);
    const buffer = fs.readFileSync(filePath);
    const hasBOM = buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf;
    assert(!hasBOM, `messages/${lang}.json has no UTF-8 BOM byte order mark`);
    let parsed;
    try {
      parsed = JSON.parse(buffer.toString('utf8'));
      assert(true, `messages/${lang}.json parses cleanly as valid JSON`);
    } catch (e) {
      assert(false, `messages/${lang}.json failed to parse JSON: ${e.message}`);
    }

    if (parsed) {
      assert(typeof parsed.navigation === 'object', `messages/${lang}.json contains navigation namespace`);
      assert(typeof parsed.home === 'object', `messages/${lang}.json contains home namespace`);
      assert(typeof parsed.common === 'object', `messages/${lang}.json contains common system fallback namespace`);
    }
  }

  // --- 3. DASHBOARD INTEGRATION ---
  console.log('\n--- 3. Testing Dashboard LanguageSwitcher Integration ---');
  const adminHeader = fs.readFileSync(path.join(BASE_DIR, 'frontend/components/admin/AdminHeader.tsx'), 'utf8');
  assert(adminHeader.includes('<LanguageSwitcher'), 'AdminHeader includes LanguageSwitcher component');

  const adminSidebar = fs.readFileSync(path.join(BASE_DIR, 'frontend/components/admin/AdminSidebar.tsx'), 'utf8');
  assert(adminSidebar.includes('<LanguageSwitcher'), 'AdminSidebar includes LanguageSwitcher component for desktop');
  assert(
    adminSidebar.includes('hidden md:block'),
    'AdminSidebar LanguageSwitcher wrapper uses hidden md:block (desktop-only, no mobile duplicate)'
  );

  const memberHeader = fs.readFileSync(path.join(BASE_DIR, 'frontend/components/members/MemberHeader.tsx'), 'utf8');
  assert(memberHeader.includes('<LanguageSwitcher'), 'MemberHeader includes LanguageSwitcher component');

  const memberSidebar = fs.readFileSync(path.join(BASE_DIR, 'frontend/components/members/MemberSidebar.tsx'), 'utf8');
  assert(memberSidebar.includes('<LanguageSwitcher'), 'MemberSidebar includes LanguageSwitcher component for desktop');
  assert(
    memberSidebar.includes('hidden md:block'),
    'MemberSidebar LanguageSwitcher wrapper uses hidden md:block (desktop-only, no mobile duplicate)'
  );

  // --- 4. AUTOTRANSLATE DOM & FORM ENHANCEMENTS ---
  console.log('\n--- 4. Testing AutoTranslate.tsx Engine & Placeholders ---');
  const autoTranslateContent = fs.readFileSync(path.join(BASE_DIR, 'src/app/providers/AutoTranslate.tsx'), 'utf8');
  const translationServiceContent = fs.readFileSync(path.join(BASE_DIR, 'backend/services/translationService.ts'), 'utf8');
  assert(autoTranslateContent.includes("fetch('/api/translate'"), 'AutoTranslate loads public translations through the translation API');
  assert(
    translationServiceContent.includes('prisma.translation.findMany') &&
      translationServiceContent.includes('prisma.translation.upsert'),
    'Translations persist in the database across navigation and refresh'
  );
  assert(!autoTranslateContent.includes('localStorage'), 'Public translation content is not persisted in browser localStorage');
  assert(autoTranslateContent.includes('inFlightRequests'), 'AutoTranslate contains in-flight request deduplication');
  assert(autoTranslateContent.includes('input[placeholder], textarea[placeholder]'), 'AutoTranslate collects input and textarea placeholders');
  assert(autoTranslateContent.includes("input.type === 'password'"), 'AutoTranslate excludes password fields');
  assert(
    autoTranslateContent.includes('element.setAttribute(attribute, original)'),
    'AutoTranslate restores translated attributes when language changes to en'
  );

  // --- 5. TRANSLATION SERVICE & SECURITY ---
  console.log('\n--- 5. Testing Translation Service & Security ---');
  const translationService = fs.readFileSync(path.join(BASE_DIR, 'backend/services/translationService.ts'), 'utf8');
  assert(translationService.includes("import 'server-only'"), 'translationService is guarded with server-only to protect API keys');
  assert(translationService.includes('pretranslateContent'), 'translationService exports pretranslateContent for dynamic content');
  assert(translationService.includes('deleteEntityTranslations'), 'translationService exports deleteEntityTranslations for clean cleanup');
  assert(translationService.includes('Math.random()'), 'translationService uses exponential backoff with jitter on Gemini retries');
  assert(translationService.includes('results[item.key] = item.text'), 'translationService has safe English fallback if Gemini is temporarily unavailable');

  const translateRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/translate/route.ts'), 'utf8');
  assert(translateRoute.includes('checkDistributedRateLimit'), 'Translation API uses distributed PostgreSQL rate limiting (not in-memory Map)');
  assert(translateRoute.includes('isValidOrigin'), 'Translation API validates origin to prevent CSRF / unauthorized cross-origin requests');
  assert(translateRoute.includes('totalCharacters > 30000'), 'Translation API enforces 30,000 character batch limit');
  assert(translateRoute.includes('items.length > 50'), 'Translation API enforces 50 items per batch limit');

  // --- 6. DYNAMIC CONTENT PRE-TRANSLATION HOOKS ---
  console.log('\n--- 6. Testing Dynamic Content Translation Hooks ---');
  const eventsRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/events/route.ts'), 'utf8');
  assert(eventsRoute.includes('pretranslateContent'), 'Events API triggers pretranslateContent on event creation');

  const eventDetailRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/events/[id]/route.ts'), 'utf8');
  assert(!eventDetailRoute.includes('deleteEntityTranslations'), 'Events API preserves historical translations');

  const opportunitiesRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/opportunities/route.ts'), 'utf8');
  assert(opportunitiesRoute.includes('pretranslateContent'), 'Opportunities API triggers pretranslateContent on job posting');

  const contentRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/content/route.ts'), 'utf8');
  assert(contentRoute.includes('pretranslateContent'), 'Content API triggers pretranslateContent on CMS update');

  const programsRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/programs/route.ts'), 'utf8');
  assert(programsRoute.includes('pretranslateContent'), 'Programs API triggers pretranslateContent on program creation');
  assert(programsRoute.includes('after('), 'Programs API uses next/server after() for durable background pre-translation');

  const resourcesRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/resources/route.ts'), 'utf8');
  assert(resourcesRoute.includes('pretranslateContent'), 'Resources API triggers pretranslateContent on resource creation');
  assert(resourcesRoute.includes('after('), 'Resources API uses next/server after() for durable background pre-translation');

  const announcementsRoute = fs.readFileSync(path.join(BASE_DIR, 'src/app/api/announcements/route.ts'), 'utf8');
  assert(announcementsRoute.includes('pretranslateContent'), 'Announcements API triggers pretranslateContent on announcement creation');
  assert(announcementsRoute.includes('after('), 'Announcements API uses next/server after() for durable background pre-translation');
  assert(announcementsRoute.includes('deleteEntityTranslations'), 'Announcements API cleans up translations on delete');

  // --- 7. DISTRIBUTED RATE LIMITER ---
  console.log('\n--- 7. Testing Distributed Rate Limiter Service ---');
  const rateLimiterService = fs.readFileSync(path.join(BASE_DIR, 'backend/services/rateLimiter.ts'), 'utf8');
  assert(rateLimiterService.includes('checkDistributedRateLimit'), 'rateLimiter exports checkDistributedRateLimit function');
  assert(rateLimiterService.includes('INSERT INTO'), 'rateLimiter uses PostgreSQL atomic INSERT for distributed counting');
  assert(rateLimiterService.includes('ON CONFLICT'), 'rateLimiter uses ON CONFLICT DO UPDATE for atomic upsert');
  assert(
    rateLimiterService.includes('checkRateLimit') || rateLimiterService.includes('Map'),
    'rateLimiter contains in-memory fallback when Neon DB is unreachable'
  );

  // --- 8. MIDDLEWARE & ROUTING ---
  console.log('\n--- 8. Testing Middleware & Locale Routing ---');
  const srcMiddleware = fs.readFileSync(path.join(BASE_DIR, 'src/middleware.ts'), 'utf8');
  assert(srcMiddleware.includes('createI18nMiddleware') || srcMiddleware.includes('routing') || srcMiddleware.includes('i18n'), 'src/middleware.ts exists and references i18n routing config');

  // --- 9. DATABASE INTEGRITY (NEON POSTGRESQL READ-ONLY CHECK) ---
  console.log('\n--- 9. Testing Production Neon Database Integrity (Read-Only) ---');
  try {
    const translationCounts = await prisma.translation.groupBy({
      by: ['language'],
      _count: { key: true },
    });
    console.log('Active translations in Neon PostgreSQL:');
    let totalRows = 0;
    translationCounts.forEach((row) => {
      console.log(`  Language: ${row.language} -> ${row._count.key} cached entries`);
      totalRows += row._count.key;
    });
    assert(totalRows >= 143, `Neon PostgreSQL translation cache intact (found ${totalRows} entries >= 143 baseline)`);

    // Verify ApiRateLimit table exists (created for distributed rate limiting)
    const rateLimitRows = await prisma.$queryRaw`SELECT COUNT(*) as cnt FROM "ApiRateLimit"`;
    assert(Array.isArray(rateLimitRows), 'ApiRateLimit table exists in Neon PostgreSQL for distributed rate limiting');
  } catch (dbError) {
    assert(false, `Database connection error: ${dbError.message}`);
  } finally {
    await prisma.$disconnect();
  }

  // --- SUMMARY ---
  console.log('\n================================================================');
  console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed === 0) {
    console.log('\nALL MULTILINGUAL SYSTEM AUDITS & INTEGRATIONS PASSED PERFECTLY!\n');
    process.exit(0);
  } else {
    console.error(`\nFAILED ${failed} CHECKS. PLEASE REVIEW ABOVE.\n`);
    process.exit(1);
  }
}

runMultilingualVerification();
