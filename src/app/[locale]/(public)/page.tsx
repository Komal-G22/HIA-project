import React from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import { CompanyLogo } from '@/frontend/components/company/CompanyProfileHeader';
import {
  Building2,
  Users,
  ShieldCheck,
  Calendar,
  Briefcase,
  ArrowRight,
  TrendingUp,
  MapPin,
  FileText,
  Clock,
  Sparkles,
  ChevronRight,
  Award,
  Zap,
} from 'lucide-react';
import prisma from '@/backend/db';
import { translateBatch, type TranslationItem } from '@/backend/services/translationService';
import { shouldSkipTranslation } from '@/lib/shared/translationPrivacy';
import { HOME_PAGE_DEFAULTS, HOME_STATISTICS_DEFAULTS } from '@/lib/cms/siteContentDefaults';
import { contentWithFallback } from '@/lib/cms/contentFallback';
import HomePageAdminEditor from '@/frontend/components/admin/HomePageAdminEditor';
import PastEventsCarousel from '@/frontend/components/events/PastEventsCarousel';
import { CmsEditable } from '@/frontend/components/cms/VisualEditor';

function mergeHomeContent(defaults: any, saved: any): any {
  return contentWithFallback(defaults, saved);
}

type HomepageEvent = {
  id: string;
  title: string;
  slug: string;
  bannerImage: string;
  description: string;
  date: Date;
  startTime: string;
  registrationFee: number;
  maxParticipantsPerCompany: number;
  registrations: Array<{ participants: Array<{ id: string }> }>;
};

type HomepagePastEvent = {
  id: string;
  title: string;
  slug: string;
  bannerImage: string | null;
  gallery: string[];
  description: string;
  date: Date;
  venue: string | null;
};

type HomepageCompany = {
  id: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  logo: string | null;
  address: string;
  productsServices: string;
};

type HomepageOpportunity = {
  id: string;
  title: string;
  opportunityType: string;
  location: string;
  description: string;
  applicationDeadline: Date;
  company: { name: string };
};

export default async function HomePage() {
  const t = await getTranslations('home');
  const common = await getTranslations('common');
  const locale = await getLocale();
  let databaseDataUnavailable = false;

  // Fetch live announcements from Neon PostgreSQL (active, not expired, most recent first)
  let announcements: any[] = [];
  try {
    announcements = await prisma.announcement.findMany({
      where: {
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } },
        ],
      },
      orderBy: [
        { priority: 'desc' }, // URGENT > HIGH > NORMAL
        { publishedAt: 'desc' },
      ],
      take: 10,
      select: { id: true, title: true, content: true, priority: true, publishedAt: true },
    });
  } catch (err) {
    // Graceful degradation — homepage still renders if DB is briefly unavailable
    databaseDataUnavailable = true;
    console.warn('[HIA] Homepage: could not fetch announcements:', err);
  }

  let upcomingEvents: HomepageEvent[] = [];
  let pastEvents: HomepagePastEvent[] = [];
  let featuredMembers: HomepageCompany[] = [];
  let recentOpportunities: HomepageOpportunity[] = [];

  try {
    const now = new Date();
    const [events, pastEventsResult, companies, opportunities] = await Promise.all([
      prisma.event.findMany({
        where: {
          isPublicVisible: true,
          status: 'UPCOMING',
          date: { gte: now },
        },
        orderBy: { date: 'asc' },
        take: 3,
        select: {
          id: true,
          title: true,
          slug: true,
          bannerImage: true,
          description: true,
          date: true,
          startTime: true,
          registrationFee: true,
          maxParticipantsPerCompany: true,
          registrations: {
            select: { participants: { select: { id: true } } },
          },
        },
      }),
      prisma.event.findMany({
        where: {
          isPublicVisible: true,
          date: { lt: now },
          OR: [
            { eventType: 'PAST' },
            { status: 'COMPLETED' },
          ],
        },
        orderBy: { date: 'desc' },
        take: 9,
        select: {
          id: true,
          title: true,
          slug: true,
          bannerImage: true,
          gallery: true,
          description: true,
          date: true,
          venue: true,
        },
      }),
      prisma.company.findMany({
        where: { isPublic: true, status: 'ACTIVE' },
        orderBy: { name: 'asc' },
        take: 3,
        select: {
          id: true,
          name: true,
          membershipNo: true,
          sector: true,
          logo: true,
          address: true,
          productsServices: true,
        },
      }),
      prisma.opportunity.findMany({
        where: {
          status: 'PUBLISHED',
          applicationDeadline: { gte: now },
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          title: true,
          opportunityType: true,
          location: true,
          description: true,
          applicationDeadline: true,
          company: { select: { name: true } },
        },
      }),
    ]);

    upcomingEvents = events;
    pastEvents = pastEventsResult;
    featuredMembers = companies;
    recentOpportunities = opportunities;
  } catch (err) {
    databaseDataUnavailable = true;
    console.warn('[HIA] Homepage: could not fetch public listings:', err);
  }

  let cms: Record<string, any> = {};
  try {
    const siteContent = await prisma.siteContent.findMany({
      where: { isPublished: true },
    });
    cms = Object.fromEntries(
      siteContent.map((item) => {
        try {
          return [item.key, JSON.parse(item.value)];
        } catch {
          return [item.key, item.value];
        }
      })
    );
  } catch (err) {
    databaseDataUnavailable = true;
    console.warn('[HIA] Homepage: could not fetch CMS content:', err);
  }

  const cmsStats = mergeHomeContent(HOME_STATISTICS_DEFAULTS, cms.home_statistics);
  const hero = cms.home_hero || {};
  const homeCms = mergeHomeContent(HOME_PAGE_DEFAULTS, cms.home_cms);
  const publishedGallery = Array.isArray(homeCms.gallery)
    ? homeCms.gallery.filter((item: any) => typeof item?.image === 'string' && item.image.trim())
    : [];
  const getHomeSectionOrder = (name: string, fallback: number) => {
    const value = Number(homeCms.sectionOrder?.[name]);
    return Number.isInteger(value) ? value : fallback;
  };
  const isHomeSectionVisible = (name: string) =>
    homeCms.sections?.[name]?.isVisible !== false;

  const dynamicItems: TranslationItem[] = [];
  const addDynamicTranslation = (key: string, text: unknown) => {
    if (typeof text === 'string' && text.trim()) {
      dynamicItems.push({ key, text });
    }
  };

  announcements.forEach((item) =>
    addDynamicTranslation(`announcement:${item.id}:title`, item.title)
  );
  upcomingEvents.forEach((event) => {
    addDynamicTranslation(`event:${event.id}:title`, event.title);
    addDynamicTranslation(`event:${event.id}:description`, event.description);
  });
  pastEvents.forEach((event) => {
    addDynamicTranslation(`event:${event.id}:title`, event.title);
    addDynamicTranslation(`event:${event.id}:description`, event.description);
  });
  featuredMembers.forEach((company) => {
    addDynamicTranslation(`company:${company.id}:sector`, company.sector);
    addDynamicTranslation(
      `company:${company.id}:productsServices`,
      company.productsServices
    );
  });
  recentOpportunities.forEach((opportunity) => {
    addDynamicTranslation(`opportunity:${opportunity.id}:title`, opportunity.title);
    addDynamicTranslation(
      `opportunity:${opportunity.id}:description`,
      opportunity.description
    );
    addDynamicTranslation(
      `opportunity:${opportunity.id}:location`,
      opportunity.location
    );
    if (!['JOB', 'APPRENTICESHIP', 'INTERNSHIP', 'TRAINING'].includes(opportunity.opportunityType)) {
      addDynamicTranslation(
        `opportunity:${opportunity.id}:opportunityType`,
        opportunity.opportunityType
      );
    }
  });
  for (const field of ['heading', 'headingHighlight', 'headingEnd', 'description']) {
    addDynamicTranslation(
      `siteContent:home_hero:home_hero_${field}`,
      hero[field]
    );
  }

  const dynamicTranslations: Record<string, string> = {};
  let dynamicTranslationUnavailable = false;
  if (locale === 'kn' && dynamicItems.length > 0) {
    const batches: TranslationItem[][] = [];
    let batch: TranslationItem[] = [];
    let batchCharacters = 0;

    for (const item of dynamicItems) {
      if (batch.length >= 30 || batchCharacters + item.text.length > 20000) {
        if (batch.length > 0) batches.push(batch);
        batch = [];
        batchCharacters = 0;
      }

      batch.push(item);
      batchCharacters += item.text.length;
    }
    if (batch.length > 0) batches.push(batch);

    try {
      const results = await Promise.all(
        batches.map((items) => translateBatch({ items, language: 'kn' }))
      );
      Object.assign(dynamicTranslations, ...results);
    } catch (err) {
      dynamicTranslationUnavailable = true;
      console.error('[HIA] Homepage dynamic translation failed:', err);
    }
  }

  const hasDynamicTranslationFallback =
    locale === 'kn' &&
    (dynamicTranslationUnavailable ||
      dynamicItems.some(
        (item) =>
          !shouldSkipTranslation(item.text) &&
          dynamicTranslations[item.key] === item.text
      ));

  const translated = (key: string, original: string) =>
    dynamicTranslations[key] || original;

  return (
    <div className="flex flex-col min-h-screen">
      {databaseDataUnavailable && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950"
        >
          {common('liveContentUnavailable')}
        </div>
      )}
      {hasDynamicTranslationFallback && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950"
        >
          {common('translationFallback')}
        </div>
      )}
      {/* 1. HERO SECTION */}
      <section
        style={{
          order: getHomeSectionOrder('hero', 0),
          display: isHomeSectionVisible('hero') ? undefined : 'none',
        }}
        className="relative bg-navy-900 text-white overflow-hidden py-20 lg:py-28 border-b-4 border-lime"
      >
        {/* Subtle geometric background overlay */}
        <div
          className="absolute inset-0 opacity-15 bg-cover bg-center mix-blend-luminosity"
          style={{
            backgroundImage: `url('${hero.bannerImage || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1600&auto=format&fit=crop&q=80'}')`,
          }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/95 to-royal-900/80"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            {/* Tagline Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-navy-800/80 border border-slate-700 text-slate-200 text-xs font-semibold uppercase tracking-wider mb-6">
              <span className="w-2 h-2 rounded-full bg-lime animate-pulse"></span>
              {t('tagline')}
            </div>

            {/* Official Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight mb-6">
              {hero.heading
                ? translated('siteContent:home_hero:home_hero_heading', hero.heading)
                : t('heading')}{' '}
              <span className="text-lime">
                {hero.headingHighlight
                  ? translated(
                      'siteContent:home_hero:home_hero_headingHighlight',
                      hero.headingHighlight
                    )
                  : t('headingHighlight')}
              </span>{' '}
              {hero.headingEnd
                ? translated('siteContent:home_hero:home_hero_headingEnd', hero.headingEnd)
                : t('headingEnd')}
            </h1>

            {/* Short Description */}
            <p className="text-lg sm:text-xl text-slate-300 leading-relaxed mb-8 font-normal">
              {hero.description
                ? translated(
                    'siteContent:home_hero:home_hero_description',
                    hero.description
                  )
                : t('description')}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/members"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-lime hover:bg-lime-light text-navy-900 font-bold text-base transition-all shadow-lg hover:shadow-lime/20"
              >
                <Users className="w-5 h-5" />
                {t('exploreMembers')}
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-navy-800/80 hover:bg-navy-700 text-white font-semibold text-base border border-slate-600 transition-colors"
              >
                {t('learnAbout')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/join"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-royal-700 hover:bg-royal-600 text-white font-semibold text-base transition-colors"
              >
                {t('applyMembership')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ANNOUNCEMENTS TICKER — Live from Neon PostgreSQL */}
      {announcements.length > 0 && (
        <section style={{ order: getHomeSectionOrder('announcements', 1), display: isHomeSectionVisible('announcements') ? undefined : 'none' }} className={`border-b py-3 ${
          announcements.some((a) => a.priority === 'URGENT')
            ? 'bg-red-50 border-red-200'
            : announcements.some((a) => a.priority === 'HIGH')
            ? 'bg-amber-50 border-amber-200'
            : 'bg-blue-50 border-blue-200'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center gap-3">
            <div className={`flex items-center gap-2 text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded shrink-0 ${
              announcements.some((a) => a.priority === 'URGENT')
                ? 'text-red-900 bg-red-100/80'
                : announcements.some((a) => a.priority === 'HIGH')
                ? 'text-amber-900 bg-amber-100/80'
                : 'text-royal-900 bg-royal-100/80'
            }`}>
              <Zap className="w-3.5 h-3.5 fill-current" />
              {announcements.some((a) => a.priority === 'URGENT')
                ? t('urgentNotice')
                : t('latestAnnouncements')}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                {announcements.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      item.priority === 'URGENT'
                        ? 'bg-red-600 animate-pulse'
                        : item.priority === 'HIGH'
                        ? 'bg-amber-500'
                        : 'bg-royal-700'
                    }`} />
                    {item.priority === 'URGENT' && (
                      <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-red-600 text-white tracking-wide">
                        {t('urgent')}
                      </span>
                    )}
                    {item.priority === 'HIGH' && (
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 tracking-wide">
                        {t('priority')}
                      </span>
                    )}
                    <span className="font-semibold text-navy-900">
                      <CmsEditable
                        target={{ kind: 'announcement', id: item.id, field: 'title' }}
                        value={item.title}
                        label="announcement title (English source)"
                      >
                        {translated(`announcement:${item.id}:title`, item.title)}
                      </CmsEditable>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. ASSOCIATION HIGHLIGHTS & STATISTICS */}
      <section
        style={{ order: getHomeSectionOrder('statistics', 2), display: isHomeSectionVisible('statistics') ? undefined : 'none' }}
        className="py-16 bg-white border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-royal-800 mb-2">
              {t('industryScaleImpact')}
            </h2>
            <p className="text-3xl font-black text-navy-900 tracking-tight">
              {t('atGlance')}
            </p>
            <p className="mt-2 text-xs text-slate-500">{t('demoFiguresNote')}</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-navy-900 text-lime flex items-center justify-center mx-auto mb-4 shadow">
                <Building2 className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {cmsStats.totalMemberIndustries}
              </p>
              <p className="text-sm font-semibold text-slate-700">{t('memberIndustries')}</p>
              <p className="text-xs text-slate-500 mt-1">{t('acrossPhases')}</p>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-royal-700 text-white flex items-center justify-center mx-auto mb-4 shadow">
                <MapPin className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {cmsStats.industrialAcresDeveloped}
              </p>
              <p className="text-sm font-semibold text-slate-700">{t('acresDeveloped')}</p>
              <p className="text-xs text-slate-500 mt-1">{t('industrialHub')}</p>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-lime-dark text-white flex items-center justify-center mx-auto mb-4 shadow">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {cmsStats.directEmploymentGenerated}
              </p>
              <p className="text-sm font-semibold text-slate-700">{t('workforceEmployed')}</p>
              <p className="text-xs text-slate-500 mt-1">{t('directIndirectJobs')}</p>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-navy-800 text-lime flex items-center justify-center mx-auto mb-4 shadow">
                <TrendingUp className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {cmsStats.annualExportTurnover}
              </p>
              <p className="text-sm font-semibold text-slate-700">{t('annualEconomicOutput')}</p>
              <p className="text-xs text-slate-500 mt-1">{t('globalDomesticSupply')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. UPCOMING EVENTS PREVIEW */}
      <section
        style={{ order: getHomeSectionOrder('events', 3), display: isHomeSectionVisible('events') ? undefined : 'none' }}
        className="py-16 bg-slate-50 border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                {t('associationCalendar')}
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                {t('upcomingEvents')}
              </h2>
            </div>
            <Link
              href="/events"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              {t('fullEventsCalendar')} <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((evt) => {
              const totalRegistrants = evt.registrations.reduce(
                (sum, r) => sum + r.participants.length,
                0
              );
              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col card-hover-effect"
                >
                  <div className="relative h-48 bg-slate-200">
                    <SafeImage src={evt.bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80'} alt={translated(`event:${evt.id}:title`, evt.title)} className="w-full h-full object-cover" />
                    <div className="absolute top-3 right-3 bg-navy-900/90 text-lime font-bold text-xs px-2.5 py-1 rounded shadow">
                      {evt.registrationFee === 0
                        ? t('freeForMembers')
                        : `₹${evt.registrationFee} ${t('feePerPerson')}`}
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-2">
                        <Calendar className="w-3.5 h-3.5 text-royal-700" />
                        <span>
                          {new Date(evt.date).toLocaleDateString(locale === 'kn' ? 'kn-IN' : 'en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                        <span>•</span>
                        <Clock className="w-3.5 h-3.5 text-royal-700" />
                        <span>{evt.startTime}</span>
                      </div>

                      <h3 className="text-lg font-bold text-navy-900 mb-2 leading-snug line-clamp-2">
                        {translated(`event:${evt.id}:title`, evt.title)}
                      </h3>

                      <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                        {translated(`event:${evt.id}:description`, evt.description)}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 py-3 border-t border-slate-100">
                        <span>
                          {t('max')} {evt.maxParticipantsPerCompany} {t('participantsPerCompany')}
                        </span>
                        <span className="font-semibold text-navy-900">
                          {totalRegistrants.toLocaleString(locale === 'kn' ? 'kn-IN' : 'en-IN')} {t('registered')}
                        </span>
                      </div>

                      <Link
                        href={`/events/${evt.slug}`}
                        className="mt-2 block w-full py-2.5 text-center text-sm font-bold rounded-lg bg-navy-900 hover:bg-royal-900 text-white transition-colors"
                      >
                        {t('viewDetailsRegister')}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PAST EVENTS PREVIEW */}
      {pastEvents.length > 0 && (
        <section
          style={{ order: getHomeSectionOrder('pastEvents', 4), display: isHomeSectionVisible('pastEvents') ? undefined : 'none' }}
          className="py-16 bg-white border-b border-slate-200"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                {t('associationCalendar')}
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                {t('pastEvents')}
              </h2>
            </div>

            <PastEventsCarousel
              events={pastEvents}
              locale={locale}
              translations={dynamicTranslations}
              labels={{
                viewFullEventDetails: t('viewFullEventDetails'),
              }}
            />
          </div>
        </section>
      )}

      {/* 5. MEMBER INDUSTRY HIGHLIGHTS */}
      <section
        style={{ order: getHomeSectionOrder('members', 4), display: isHomeSectionVisible('members') ? undefined : 'none' }}
        className="py-16 bg-white border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                {t('industryExcellence')}
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                {t('featuredMemberIndustries')}
              </h2>
            </div>
            <Link
              href="/members"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              {t('browseDirectory')} <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredMembers.map((company) => (
              <div
                key={company.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between card-hover-effect"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-royal-800 bg-royal-50 px-2 py-0.5 rounded border border-royal-100">
                      {company.membershipNo || t('hiaMember')}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {translated(`company:${company.id}:sector`, company.sector)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <CompanyLogo company={company} size="md" />
                    <h3 className="font-bold text-navy-900 leading-tight" data-no-translate="true">
                      {company.name}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 mb-4">
                    {translated(
                      `company:${company.id}:productsServices`,
                      company.productsServices
                    )}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 truncate max-w-[180px]" data-no-translate="true">
                    {company.address}
                  </span>
                  <Link
                    href={`/members/${company.id}`}
                    className="text-xs font-bold text-royal-700 hover:text-navy-900 flex items-center gap-1"
                  >
                    {t('profile')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LATEST INDUSTRIAL OPPORTUNITIES (Jobs & Training) */}
      <section
        style={{ order: getHomeSectionOrder('opportunities', 5), display: isHomeSectionVisible('opportunities') ? undefined : 'none' }}
        className="py-16 bg-lightBlue-50 border-b border-lightBlue-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                {t('careersTalentHub')}
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                {t('latestOpportunities')}
              </h2>
            </div>
            <Link
              href="/opportunities"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              {t('viewAllOpenings')} <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentOpportunities.map((opp) => {
              const opportunityTypeLabels: Record<string, string> = {
                JOB: t('jobOpportunity'),
                APPRENTICESHIP: t('apprenticeshipOpportunity'),
                INTERNSHIP: t('internshipOpportunity'),
                TRAINING: t('trainingOpportunity'),
              };

              return (
                <div
                  key={opp.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between card-hover-effect"
                >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-lime/20 text-lime-dark text-xs font-bold px-2 py-0.5 rounded border border-lime/30">
                      {opportunityTypeLabels[opp.opportunityType] ||
                        translated(
                          `opportunity:${opp.id}:opportunityType`,
                          opp.opportunityType
                        )}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {t('deadline')} {new Date(opp.applicationDeadline).toLocaleDateString(locale === 'kn' ? 'kn-IN' : 'en-IN', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-navy-900 mb-1">
                    {translated(`opportunity:${opp.id}:title`, opp.title)}
                  </h3>
                  <p className="text-xs font-semibold text-royal-700 mb-3" data-no-translate="true">
                    {opp.company.name}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-3 mb-4">
                    {translated(
                      `opportunity:${opp.id}:description`,
                      opp.description
                    )}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {translated(`opportunity:${opp.id}:location`, opp.location)}
                  </span>
                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 hover:text-royal-700"
                  >
                    {t('applyNow')} <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. INDUSTRIAL AREA GALLERY & INFRASTRUCTURE PREVIEW */}
      {publishedGallery.length > 0 && (
      <section
        style={{ order: getHomeSectionOrder('gallery', 6), display: isHomeSectionVisible('gallery') ? undefined : 'none' }}
        className="py-16 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
              {t('photographicTour')}
            </span>
            <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
              {t('industrialLandscape')}
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              {t('landscapeDescription')}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {publishedGallery.map((item: any, index: number) => (
              <div key={`${item.image}-${index}`} className="group relative rounded-xl overflow-hidden h-52 bg-slate-100">
                <SafeImage
                  src={item.image}
                  alt={item.alt || (item.altKey ? t(item.altKey) : '')}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-transparent to-transparent flex items-end p-4">
                  <p className="text-white font-semibold text-xs">{item.caption || (item.captionKey ? t(item.captionKey) : '')}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/industries"
              className="inline-flex items-center gap-2 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              {t('exploreInfrastructureMap')} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
      )}

      {/* 8. CALL TO ACTION / JOIN HIA */}
      <section
        style={{ order: getHomeSectionOrder('cta', 7), display: isHomeSectionVisible('cta') ? undefined : 'none' }}
        className="bg-navy-900 text-white py-16 border-t border-navy-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            {t('membershipCtaHeading')}
          </h2>
          <p className="text-slate-300 text-base max-w-2xl mx-auto mb-8">
            {t('membershipCtaDescription')}
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/join"
              className="px-8 py-3.5 rounded-lg bg-lime hover:bg-lime-light text-navy-900 font-bold text-base transition-colors shadow-lg"
            >
              {t('applyForHiaMembership')}
            </Link>
            <Link
              href="/contact"
              className="px-8 py-3.5 rounded-lg bg-royal-800 hover:bg-royal-700 text-white font-bold text-base transition-colors"
            >
              {t('contactSecretariat')}
            </Link>
          </div>
        </div>
      </section>
      <HomePageAdminEditor />
    </div>
  );
}
