import React from 'react';
import Link from 'next/link';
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
  Info,
  Calendar,
} from 'lucide-react';
import { getLocale } from 'next-intl/server';
import prisma from '@/backend/db';
import { INDUSTRIES_PAGE_DEFAULTS } from '@/lib/cms/siteContentDefaults';
import { emptyContentShape } from '@/lib/cms/emptyContentShape';

function mergeIndustryContent(defaults: any, saved: any): any {
  if (Array.isArray(defaults)) return Array.isArray(saved) ? saved : defaults;
  if (defaults && typeof defaults === 'object') {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaults;
    return Object.fromEntries(
      Object.keys({ ...defaults, ...saved }).map((key) => [
        key,
        key in saved
          ? key in defaults
            ? mergeIndustryContent(defaults[key], saved[key])
            : saved[key]
          : defaults[key],
      ])
    );
  }
  if (typeof defaults === 'string') return typeof saved === 'string' ? saved : defaults;
  return saved === undefined ? defaults : saved;
}

export default async function IndustriesPage() {
  const locale = await getLocale();
  let savedIndustriesCms: any = {};
  try {
    const content = await prisma.siteContent.findUnique({
      where: { key: 'industries_cms' },
    });
    if (content?.isPublished) savedIndustriesCms = JSON.parse(content.value);
  } catch (error) {
    console.warn('[HIA] Industries CMS could not be loaded:', error);
  }
  const localeContent =
    savedIndustriesCms?.[locale] && typeof savedIndustriesCms[locale] === 'object'
      ? savedIndustriesCms[locale]
      : savedIndustriesCms;
  const industriesCms = mergeIndustryContent(emptyContentShape(INDUSTRIES_PAGE_DEFAULTS), localeContent);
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
  };
  const sectorColors = [
    'border-l-royal-700',
    'border-l-navy-900',
    'border-l-lime-dark',
    'border-l-amber-600',
    'border-l-blue-600',
    'border-l-indigo-600',
    'border-l-teal-600',
  ];
  const sectors = industriesCms.sectors.items.map((sector: any, index: number) => ({
    ...sector,
    icon: iconMap[sector.icon] || Factory,
    color: sectorColors[index % sectorColors.length],
  }));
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
      {/* Hero Banner */}
      <section className="bg-navy-900 text-white py-16 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              {industriesCms.heroBadge}
            </span>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-4">
              {industriesCms.heading || 'Harohalli Industrial Area'}
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              {industriesCms.description ||
                'A premier industrial manufacturing hub situated along NH-948 in Ramanagara District, developed by the Karnataka Industrial Areas Development Board (KIADB) and nurtured by HIA.'}
            </p>
          </div>
        </div>
      </section>

      {/* Notice Disclaimer */}
      {industriesCms.statisticsNotice && <div className="bg-amber-50 border-b border-amber-200 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-3 text-xs text-amber-800">
          <Info className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            {industriesCms.statisticsNotice}
          </span>
        </div>
      </div>}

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

        {/* 2. INDUSTRIAL SECTORS */}
        {industriesCms.sections?.sectors?.isVisible !== false && <section
          style={{ order: getSectionOrder('sectors', 1) }}
        >
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">{industriesCms.sectors.badge}</span>
            <h2 className="text-3xl font-black text-navy-900">{industriesCms.sectors.heading}</h2>
            <p className="text-sm text-slate-600 mt-1">
              {industriesCms.sectors.description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sectors.map((sector, idx) => {
              const IconComp = sector.icon;
              return (
                <div
                  key={idx}
                  className={`bg-white rounded-xl border border-slate-200 border-l-4 ${sector.color} p-6 shadow-sm card-hover-effect flex flex-col justify-between`}
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-navy-900 mb-4">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-navy-900 text-lg mb-2 leading-tight">
                      {sector.name}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {sector.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 text-xs">
                    <div className="flex justify-between items-center text-slate-500 mb-1">
                      <span>Scale:</span>
                      <span className="font-semibold text-navy-900">{sector.unitsCount}</span>
                    </div>
                    <div className="text-slate-500">
                      <span className="font-medium text-slate-700">Key outputs:</span> {sector.keyProducts}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>}

        {/* 3. INFRASTRUCTURE & COMMON FACILITIES */}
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

        {/* 4. INDUSTRIAL AREA MAP & PHOTO GALLERY */}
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
                <img src={image.image} alt={image.alt} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </section>}
      </div>
    </div>
  );
}
