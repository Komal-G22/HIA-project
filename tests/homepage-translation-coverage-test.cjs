const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const english = JSON.parse(
  fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8')
);
const kannada = JSON.parse(
  fs.readFileSync(path.join(root, 'messages/kn.json'), 'utf8')
);
const homepage = fs.readFileSync(
  path.join(root, 'src/app/[locale]/(public)/page.tsx'),
  'utf8'
);
const autoTranslate = fs.readFileSync(
  path.join(root, 'src/app/providers/AutoTranslate.tsx'),
  'utf8'
);
const languageProvider = fs.readFileSync(
  path.join(root, 'src/app/providers/LanguageProvider.tsx'),
  'utf8'
);
const rootLayout = fs.readFileSync(
  path.join(root, 'src/app/layout.tsx'),
  'utf8'
);
const intlProvider = fs.readFileSync(
  path.join(root, 'src/app/providers/IntlProvider.tsx'),
  'utf8'
);
const translationRoute = fs.readFileSync(
  path.join(root, 'src/app/api/translate/route.ts'),
  'utf8'
);
const switcher = fs.readFileSync(
  path.join(root, 'frontend/components/layout/LanguageSwitcher.tsx'),
  'utf8'
);
const navbar = fs.readFileSync(
  path.join(root, 'frontend/components/layout/Navbar.tsx'),
  'utf8'
);
const footer = fs.readFileSync(
  path.join(root, 'frontend/components/layout/Footer.tsx'),
  'utf8'
);
const cmsDefaults = fs.readFileSync(
  path.join(root, 'lib/cms/siteContentDefaults.ts'),
  'utf8'
);

let passed = 0;

function check(condition, message) {
  assert.ok(condition, message);
  passed += 1;
}

const homepageKeys = [
  'industryScaleImpact',
  'atGlance',
  'memberIndustries',
  'acresDeveloped',
  'workforceEmployed',
  'annualEconomicOutput',
  'associationCalendar',
  'upcomingEvents',
  'fullEventsCalendar',
  'industryExcellence',
  'featuredMemberIndustries',
  'browseDirectory',
  'careersTalentHub',
  'latestOpportunities',
  'viewAllOpenings',
  'photographicTour',
  'industrialLandscape',
  'landscapeDescription',
  'captionCnc',
  'captionSteel',
  'captionWarehousing',
  'captionAutomotive',
  'altCnc',
  'altSteel',
  'altWarehousing',
  'altAutomotive',
  'exploreInfrastructureMap',
  'membershipCtaHeading',
  'membershipCtaDescription',
  'applyForHiaMembership',
  'contactSecretariat',
  'demoFiguresNote',
  'acrossPhases',
  'industrialHub',
  'directIndirectJobs',
  'globalDomesticSupply',
];
const cmsGalleryKeys = new Set([
  'captionCnc',
  'captionSteel',
  'captionWarehousing',
  'captionAutomotive',
  'altCnc',
  'altSteel',
  'altWarehousing',
  'altAutomotive',
]);

for (const key of homepageKeys) {
  check(
    typeof english.home[key] === 'string' && english.home[key].trim().length > 0,
    `English homepage message "${key}" is present`
  );
  check(
    typeof kannada.home[key] === 'string' &&
      /[\u0C80-\u0CFF]/.test(kannada.home[key]),
    `Kannada homepage message "${key}" is present in Kannada script`
  );
  if (cmsGalleryKeys.has(key)) {
    check(
      cmsDefaults.includes(`'${key}'`) &&
        homepage.includes('t(item.captionKey)') &&
        homepage.includes('t(item.altKey)'),
      `CMS-managed homepage gallery renders localized message "${key}"`
    );
  } else {
    check(
      homepage.includes(`t('${key}')`),
      `Homepage renders localized message "${key}"`
    );
  }
}

const navigationKeys = [
  'topAddress',
  'secretariatDesk',
  'notifications',
  'markAllRead',
  'noNotifications',
  'historyVisionMission',
  'officeBearersTerm',
  'events',
  'upcomingConclavesMeetings',
  'safetySkillingCertifications',
  'jobs',
  'mobileTagline',
  'aboutOverview',
  'openMenu',
  'closeMenu',
  'toggleAboutMenu',
  'toggleEventsMenu',
  'mainNavigation',
  'selectLanguage',
];

for (const key of navigationKeys) {
  check(
    typeof kannada.navigation[key] === 'string' &&
      /[\u0C80-\u0CFF]/.test(kannada.navigation[key]),
    `Kannada navigation message "${key}" is present`
  );
  check(
    switcher.includes(`navigation.${key}`) || navbar.includes(`t('${key}')`),
    `Navigation renders localized message "${key}"`
  );
}

check(homepage.includes("getTranslations('home')"), 'Homepage uses next-intl messages');
check(homepage.includes("await getLocale()"), 'Homepage uses the active server locale');
check(homepage.includes('prisma.event.findMany'), 'Homepage fetches upcoming events from the database');
check(homepage.includes('prisma.company.findMany'), 'Homepage fetches public member industries');
check(homepage.includes('prisma.opportunity.findMany'), 'Homepage fetches published opportunities');
check(homepage.includes('prisma.announcement.findMany'), 'Homepage fetches current announcements');
check(homepage.includes("where: { isPublic: true, status: 'ACTIVE' }"), 'Member query excludes private and inactive companies');
check(homepage.includes("status: 'PUBLISHED'"), 'Opportunity query includes published records only');
check(homepage.includes("status: 'UPCOMING'"), 'Event query includes upcoming records only');
check(homepage.includes("translateBatch({ items, language: 'kn' })"), 'Dynamic homepage data uses the Gemini-backed cache service');
check(homepage.includes('announcement:${item.id}:title'), 'Announcement titles use the existing translation-cache key');
check(homepage.includes('event:${event.id}:description'), 'Event descriptions use the existing translation-cache key');
check(homepage.includes('opportunity:${opportunity.id}:description'), 'Opportunity descriptions use the existing translation-cache key');
check(homepage.includes('siteContent:home_hero:home_hero_${field}'), 'CMS hero content uses the existing translation-cache key');
check(homepage.includes('company:${company.id}:productsServices'), 'Member industry details receive dynamic translation');
check(!homepage.includes('company:${company.id}:address'), 'Official company addresses are not sent for translation');
check(homepage.includes('hasDynamicTranslationFallback'), 'Homepage reports unavailable dynamic translations');
check(homepage.includes('data-no-translate="true"'), 'Official member names and addresses are excluded from DOM translation');
check(homepage.includes("locale === 'kn' ? 'kn-IN' : 'en-IN'"), 'Dates use the selected locale');
check(homepage.includes('{company.name}'), 'Official company names remain unchanged');
check(
  !homepage.includes('const upcomingEvents: any[] = [];') &&
    !homepage.includes('const featuredMembers: any[] = [];') &&
    !homepage.includes('const recentOpportunities: any[] = [];'),
  'Homepage no longer hardcodes its dynamic listings to empty arrays'
);

check(autoTranslate.includes('new MutationObserver'), 'Automatic translation observes later-rendered content');
check(autoTranslate.includes('inFlightRequests'), 'Automatic translation deduplicates concurrent requests');
check(autoTranslate.includes('result.failedKeys') && autoTranslate.includes("t('translationFallback')"), 'DOM translation failures show a localized fallback notice');
check(translationRoute.includes('failedKeys'), 'Translation API identifies fallback translations');
check(autoTranslate.includes('isUsableTranslation'), 'Cached and generated DOM translations are validated');
check(
  autoTranslate.includes('getAttribute(target.attribute) !== translated'),
  'Observer does not write unchanged attributes and retrigger itself'
);
check(
  autoTranslate.includes('previousTranslation') &&
    autoTranslate.includes('translatedTextValues'),
  'Observer distinguishes React source updates from its own translated text'
);
check(
  switcher.includes('router.refresh()') &&
    !switcher.includes('window.location.reload()'),
  'Language changes update client messages and refresh server content without a full reload'
);
check(
  languageProvider.includes("localStorage.setItem('hia-language', initialLanguage)") &&
    !languageProvider.includes('setLanguageState(storedLocale)'),
  'Server cookie locale remains authoritative during hydration'
);
check(
  rootLayout.includes('<IntlProvider messagesByLocale={messagesByLocale}>') &&
    intlProvider.includes('messagesByLocale[language]') &&
    intlProvider.includes('<NextIntlClientProvider locale={language}'),
  'CMS-aware English and Kannada catalogs are available through the application-wide provider'
);
check(navbar.includes("useTranslations('navigation')"), 'Navigation and dropdowns use localized messages');
check(footer.includes("getTranslations('footer')"), 'Homepage footer uses localized messages');

const renderedFooterKeys = new Set([...footer.matchAll(/\bt\('([^']+)'\)/g)].map((match) => match[1]));
for (const key of renderedFooterKeys) {
  check(typeof english.footer[key] === 'string' && english.footer[key].trim().length > 0, `English footer message "${key}" is present`);
  if (key === 'administrativeAddress') {
    check(
      kannada.footer[key] === english.footer[key],
      'Official administrative address remains unchanged'
    );
  } else {
    check(
      typeof kannada.footer[key] === 'string' &&
        /[\u0C80-\u0CFF]/.test(kannada.footer[key]),
      `Kannada footer message "${key}" is present`
    );
  }
  check(footer.includes(`t('${key}')`), `Footer renders localized message "${key}"`);
}

for (const key of [
  'jobOpportunity',
  'apprenticeshipOpportunity',
  'internshipOpportunity',
  'trainingOpportunity',
]) {
  check(
    /[\u0C80-\u0CFF]/.test(kannada.home[key]),
    `Opportunity label "${key}" is localized in Kannada`
  );
}

console.log(`Homepage translation coverage: ${passed} checks passed.`);
