import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import {
  Factory,
  Wrench,
  Car,
  UtensilsCrossed,
  Truck,
  Cpu,
  Layers,
  Zap,
  Droplets,
  Recycle,
  Building,
  MapPin,
  Clock,
  ArrowRight,
  Calendar,
  HeartPulse,
  Shirt,
  Printer,
} from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import prisma from '@/backend/db';
import { INDUSTRIES_PAGE_DEFAULTS } from '@/lib/cms/siteContentDefaults';
import { contentWithFallback } from '@/lib/cms/contentFallback';
import { INDUSTRY_CATEGORIES } from '@/lib/industryCategories';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const sectionTitle = locale === 'kn' ? 'ಕೈಗಾರಿಕೆಗಳು' : 'Industries';
  return {
    title: `${sectionTitle} | Harohalli Industrial Association`,
    description: 'Explore the industries, infrastructure, and industrial development of Harohalli through Harohalli Industrial Association (HIA).',
  };
}

function mergeIndustryContent(defaults: any, saved: any): any {
  return contentWithFallback(defaults, saved);
}

export default async function IndustriesPage() {
  const locale = await getLocale();
  const common = await getTranslations('common');
  let databaseDataUnavailable = false;
  let savedIndustriesCms: any = {};
  try {
    const content = await prisma.siteContent.findUnique({
      where: { key: 'industries_cms' },
    });
    if (content?.isPublished) savedIndustriesCms = JSON.parse(content.value);
  } catch (error) {
    databaseDataUnavailable = true;
    console.warn('[HIA] Industries CMS could not be loaded:', error);
  }
  const localeContent =
    savedIndustriesCms?.[locale] && typeof savedIndustriesCms[locale] === 'object'
      ? savedIndustriesCms[locale]
      : savedIndustriesCms;
  const industriesCms = mergeIndustryContent(INDUSTRIES_PAGE_DEFAULTS, localeContent);
  let memberCounts: Record<string, number> = {};
  try {
    const grouped = await prisma.company.groupBy({
      by: ['sector'],
      where: { status: 'ACTIVE', isPublic: true, sector: { in: INDUSTRY_CATEGORIES.map((category) => category.en) } },
      _count: { _all: true },
    });
    memberCounts = Object.fromEntries(grouped.map((row) => [row.sector, row._count._all]));
  } catch (error) {
    databaseDataUnavailable = true;
    console.warn('[HIA] Industry member counts could not be loaded:', error);
  }
  const savedHeading = typeof industriesCms.heading === 'string' ? industriesCms.heading.trim() : '';
  const pageHeading = !savedHeading || savedHeading === 'Harohalli Industrial Area'
    ? 'Harohalli Industrial Association'
    : savedHeading;
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    factory: Factory,
    wrench: Wrench,
    car: Car,
    food: UtensilsCrossed,
    truck: Truck,
    cpu: Cpu,
    layers: Layers,
    power: Zap,
    water: Droplets,
    recycle: Recycle,
    building: Building,
    map: MapPin,
    clock: Clock,
    health: HeartPulse,
    shirt: Shirt,
    printer: Printer,
  };
  const timeline = industriesCms.timeline.items;
  const sectionOrder = industriesCms.sectionOrder || {
    overview: 0,
    sectors: 1,
    infrastructure: 2,
    map: 3,
  };
  const getSectionOrder = (name: string, fallback: number) => {
    const value = Number(sectionOrder[name]);
    return Number.isInteger(value) ? value : fallback;
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {databaseDataUnavailable && (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950"
        >
          {common('liveContentUnavailable')}
        </div>
      )}
      {/* Hero Banner */}
      <section className="bg-navy-900 text-white py-16 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              {industriesCms.heroBadge}
            </span>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-4">
              {pageHeading}
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              {industriesCms.description ||
                'A premier industrial manufacturing hub situated along NH-948 in Ramanagara District, developed by the Karnataka Industrial Areas Development Board (KIADB) and nurtured by HIA.'}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-16">
        {/* 1. OVERVIEW & TIMELINE */}
        {industriesCms.sections?.overview?.isVisible !== false && <section
          style={{ order: getSectionOrder('overview', 0) }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          <div className="lg:col-span-7 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
            <h2 className="text-2xl font-black text-navy-900 mb-4">{industriesCms.overview.heading}</h2>
            <div className="space-y-4 text-slate-700 text-sm leading-relaxed">
              {industriesCms.overview.paragraphs.map((paragraph: string, index: number) => (
                <p key={index}>{paragraph}</p>
              ))}
              <div className="p-4 rounded-xl bg-lightBlue-50 border border-lightBlue-200 mt-4">
                <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider mb-2">{industriesCms.overview.locationHeading}</h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                  {industriesCms.overview.locationAdvantages.map((item: string, index: number) => (
                    <li key={index}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
            <h2 className="text-xl font-black text-navy-900 mb-4">{industriesCms.timeline.heading}</h2>
            <div className="space-y-5">
              {timeline.map((item, idx) => (
                <div key={idx} className="relative pl-6 border-l-2 border-royal-200">
                  <span className="absolute -left-1.5 top-0.5 w-3 h-3 rounded-full bg-royal-700 border-2 border-white"></span>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="text-navy-900">{item.phase}</span>
                    <span className="text-royal-700 bg-royal-50 px-1.5 py-0.5 rounded">{item.year}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-normal">{item.details}</p>
                </div>
              ))}
            </div>
          </div>
        </section>}

        <section aria-labelledby="member-industries-heading" className="order-1">
          <div className="mb-8 max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">HIA member directory</span>
            <h2 id="member-industries-heading" className="mt-1 text-3xl font-black text-navy-900">
              {locale === 'kn' ? 'ಉದ್ಯಮದ ಪ್ರಕಾರ ಸದಸ್ಯ ಕಂಪನಿಗಳು' : 'Explore Members by Industry'}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {locale === 'kn' ? 'ಪ್ರಸ್ತುತ ಸಾರ್ವಜನಿಕವಾಗಿ ಪಟ್ಟಿ ಮಾಡಲಾದ HIA ಸದಸ್ಯ ಕಂಪನಿಗಳನ್ನು ಉದ್ಯಮದ ಪ್ರಕಾರ ವೀಕ್ಷಿಸಿ.' : 'Browse currently approved and publicly listed HIA member companies by industry.'}
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {INDUSTRY_CATEGORIES.map((category) => {
              const Icon = iconMap[category.icon] || Factory;
              return <article key={category.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-royal-50 text-royal-800"><Icon className="h-5 w-5" /></div>
                <h3 className="text-base font-bold leading-snug text-navy-900">{locale === 'kn' ? category.kn : category.en}</h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{locale === 'kn' ? category.description.kn : category.description.en}</p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold text-slate-600">{memberCounts[category.en] || 0} {locale === 'kn' ? 'ಕಂಪನಿಗಳು' : 'companies'}</span>
                  <Link href={`/industries/${category.id}`} className="inline-flex items-center gap-1 rounded-lg bg-royal-700 px-3 py-2 text-xs font-bold text-white hover:bg-royal-800">
                    {locale === 'kn' ? 'ಸದಸ್ಯರನ್ನು ನೋಡಿ' : 'View Members'} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>;
            })}
          </div>
        </section>

        {/* INFRASTRUCTURE & COMMON FACILITIES */}
        {industriesCms.sections?.infrastructure?.isVisible !== false && <section
          style={{ order: getSectionOrder('infrastructure', 2) }}
          className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm"
        >
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">{industriesCms.infrastructure.badge}</span>
            <h2 className="text-3xl font-black text-navy-900">{industriesCms.infrastructure.heading}</h2>
            <p className="text-sm text-slate-600 mt-1">
              {industriesCms.infrastructure.description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {industriesCms.infrastructure.items.map((item: any, index: number) => {
              const Icon = iconMap[item.icon] || Building;
              return (
                <div key={index} className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="w-10 h-10 rounded-lg bg-navy-900 text-lime flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-navy-900 mb-1">{item.heading}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>}

        {/* INDUSTRIAL AREA MAP & PHOTO GALLERY */}
        {industriesCms.sections?.map?.isVisible !== false && <section
          style={{ order: getSectionOrder('map', 3) }}
          className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">{industriesCms.map.badge}</span>
              <h2 className="text-3xl font-black text-navy-900">{industriesCms.map.heading}</h2>
            </div>
            <a
              href={industriesCms.map.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 md:mt-0 inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:underline"
            >
              {industriesCms.map.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Interactive Google Map Embed */}
          <div className="w-full h-96 rounded-xl overflow-hidden border border-slate-300 shadow-inner mb-8 bg-slate-100">
            <iframe
              title="Harohalli Industrial Area Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              src={industriesCms.map.embedUrl}
            ></iframe>
          </div>

          {/* Gallery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {industriesCms.gallery.map((image: any, index: number) => (
              <div key={index} className="rounded-lg overflow-hidden h-48 bg-slate-100 border border-slate-200">
                <SafeImage src={image.image} alt={image.alt || 'Industry photo'} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </section>}
      </div>
    </div>
  );
}
