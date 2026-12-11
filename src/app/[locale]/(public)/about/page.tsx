'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { ABOUT_PAGE_DEFAULTS } from '@/lib/cms/siteContentDefaults';
import { emptyContentShape } from '@/lib/cms/emptyContentShape';
import {
  Building2,
  Target,
  Eye,
  Award,
  Users,
  ShieldCheck,
  CheckCircle2,
  Mail,
  ChevronRight,
  ExternalLink,
  UserRound,
} from 'lucide-react';

function OfficeBearerCard({ bearer }: { bearer: any }) {
  const [imageFailed, setImageFailed] = useState(false);
  const photoUrl = typeof bearer.image === 'string' ? bearer.image.trim() : '';

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="w-28 h-28 rounded-full mx-auto mb-5 overflow-hidden border-[3px] border-royal-700 bg-slate-100 shadow-md">
        {photoUrl && !imageFailed ? (
          <img
            src={photoUrl}
            alt={`Official portrait of ${bearer.name}`}
            className="w-full h-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200 text-slate-500"
            role="img"
            aria-label={`Official photograph not available for ${bearer.name}`}
          >
            <UserRound className="w-12 h-12" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <h4 className="font-bold text-navy-900 text-base leading-tight mb-2">{bearer.name}</h4>
      <span className="inline-block px-3 py-1 rounded-full bg-royal-50 text-royal-800 text-xs font-bold">
        {bearer.designation}
      </span>
    </article>
  );
}

function mergeAboutContent(saved: any, locale: string) {
  const localized =
    saved && typeof saved === 'object' && saved[locale] && typeof saved[locale] === 'object'
      ? saved[locale]
      : saved;
  const merge = (defaults: any, value: any): any => {
    if (Array.isArray(defaults)) return Array.isArray(value) ? value : defaults;
    if (defaults && typeof defaults === 'object') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
      return Object.fromEntries(
        Object.keys({ ...defaults, ...value }).map((key) => [
          key,
          key in value
            ? key in defaults
              ? merge(defaults[key], value[key])
              : value[key]
            : defaults[key],
        ])
      );
    }
    if (typeof defaults === 'string') return typeof value === 'string' ? value : defaults;
    if (typeof defaults === 'number') return typeof value === 'number' ? value : defaults;
    if (typeof defaults === 'boolean') return typeof value === 'boolean' ? value : defaults;
    return value === undefined ? defaults : value;
  };
  return merge(emptyContentShape(ABOUT_PAGE_DEFAULTS), localized);
}

export default function AboutPage() {
  const locale = useLocale();
  const [teamName, setTeamName] = useState('');
  const [tenure, setTenure] = useState('');
  const [officeBearers, setOfficeBearers] = useState<any[]>([]);
  const [managementCommittee, setManagementCommittee] = useState<any[]>([]);
  const [charterMembers, setCharterMembers] = useState<any[]>([]);
  const [aboutCms, setAboutCms] = useState<any>(() => mergeAboutContent({}, locale));

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const res = await fetch('/api/content', { cache: 'no-store' });
        const data = await res.json();

        if (data.contents) {
          const bearerContent = data.contents.office_bearers_2026_2028;
          if (Array.isArray(bearerContent)) {
            setOfficeBearers(bearerContent.filter((bearer: any) =>
              bearer && typeof bearer.name === 'string' && bearer.name.trim() &&
              typeof bearer.designation === 'string' && bearer.designation.trim()
            ));
          } else if (bearerContent && Array.isArray(bearerContent.officeBearers)) {
            setTeamName(typeof bearerContent.teamName === 'string' ? bearerContent.teamName : '');
            setTenure(typeof bearerContent.tenure === 'string' ? bearerContent.tenure : '');
            setOfficeBearers(bearerContent.officeBearers.filter((bearer: any) =>
              bearer && typeof bearer.name === 'string' && bearer.name.trim() &&
              typeof bearer.designation === 'string' && bearer.designation.trim()
            ));
          }

          if (Array.isArray(data.contents.management_committee_2026_2028)) {
            setManagementCommittee(data.contents.management_committee_2026_2028);
          }
          if (Array.isArray(data.contents.charter_members)) {
            setCharterMembers(data.contents.charter_members);
          }
          if (data.contents.about_cms) {
            setAboutCms(mergeAboutContent(data.contents.about_cms, locale));
          }
        }
      } catch (error) {
        console.error('Failed to load association leadership content:', error);
      }
    };

    fetchContent();
  }, [locale]);

  const sectionOrder = aboutCms.sectionOrder || {};
  const getSectionOrder = (name: string, fallback: number) => {
    const value = Number(sectionOrder[name]);
    return Number.isInteger(value) ? value : fallback;
  };
  const isSectionVisible = (name: string) =>
    aboutCms.sections?.[name]?.isVisible !== false;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header Banner */}
      <section className="bg-navy-900 text-white py-16 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 border border-slate-700 text-lime text-xs font-bold uppercase tracking-wider mb-4">
              {aboutCms.heroBadge}
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-4">
              {aboutCms.heading}
            </h1>
            {aboutCms.description && (
              <p className="text-slate-300 text-lg leading-relaxed mb-4">
                {aboutCms.description}
              </p>
            )}
            <p className="text-slate-300 text-lg leading-relaxed">
              {aboutCms.introduction}
            </p>
          </div>
          {Array.isArray(aboutCms.descriptionImages) &&
            aboutCms.descriptionImages.some((image: any) => typeof image?.url === 'string' && image.url.trim()) && (
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {aboutCms.descriptionImages
                  .filter((image: any) => typeof image?.url === 'string' && image.url.trim())
                  .map((image: any, index: number) => (
                    <figure
                      key={`${image.url}-${index}`}
                      className="overflow-hidden rounded-2xl border border-navy-700 bg-navy-800 shadow-lg"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.url}
                        alt={image.alt || image.caption || ''}
                        loading="lazy"
                        className="aspect-[16/9] w-full object-cover"
                      />
                      {image.caption && (
                        <figcaption className="px-4 py-3 text-xs font-semibold text-slate-300">
                          {image.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
              </div>
            )}
        </div>
      </section>

      {/* Quick Anchor Navigation */}
      <div className="sticky top-20 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto gap-4 py-3 text-xs sm:text-sm font-semibold">
          {aboutCms.navigation.map((item: any, index: number) => (
            <a
              key={`${item.target}-${index}`}
              href={`#${item.target}`}
              className={`whitespace-nowrap py-1 ${
                item.target === 'office-bearers'
                  ? 'text-royal-800 font-bold border-b-2 border-royal-800'
                  : 'text-slate-600 hover:text-royal-800'
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-16">
        {/* 1. ASSOCIATION HISTORY */}
        <section
          id="history"
          style={{ order: getSectionOrder('history', 0), display: isSectionVisible('history') ? undefined : 'none' }}
          className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-royal-100 text-royal-800 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">{aboutCms.history.badge}</span>
              <h2 className="text-2xl sm:text-3xl font-black text-navy-900">{aboutCms.history.heading}</h2>
            </div>
          </div>

          <div className="prose max-w-none text-slate-700 leading-relaxed space-y-4">
            {aboutCms.history.paragraphs.map((paragraph: string, index: number) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </section>

        {/* 2. VISION & MISSION */}
        <section
          id="vision-mission"
          style={{ order: getSectionOrder('visionMission', 1), display: isSectionVisible('visionMission') ? undefined : 'none' }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          <div className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-royal-900 text-lime flex items-center justify-center mb-6 shadow">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-navy-900 mb-4">{aboutCms.vision.heading}</h3>
              <p className="text-slate-700 leading-relaxed">
                {aboutCms.vision.text}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-royal-800 font-bold">
              <span className="w-2 h-2 rounded-full bg-lime"></span> {aboutCms.vision.caption}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-navy-900 text-white flex items-center justify-center mb-6 shadow">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-navy-900 mb-4">{aboutCms.mission.heading}</h3>
              <ul className="space-y-3 text-slate-700 leading-relaxed text-sm">
                {aboutCms.mission.items.map((item: string, index: number) => (
                  <li key={index} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-lime shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-navy-900 font-bold">
              <span className="w-2 h-2 rounded-full bg-royal-700"></span> {aboutCms.mission.caption}
            </div>
          </div>
        </section>

        {/* 3. OBJECTIVES */}
        <section
          id="objectives"
          style={{ order: getSectionOrder('objectives', 2), display: isSectionVisible('objectives') ? undefined : 'none' }}
          className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm"
        >
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">{aboutCms.objectives.badge}</span>
            <h2 className="text-2xl sm:text-3xl font-black text-navy-900">{aboutCms.objectives.heading}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {aboutCms.objectives.items.map((item: any, index: number) => (
              <div key={index} className="p-5 rounded-xl bg-lightBlue-50 border border-lightBlue-200">
                <h4 className="font-bold text-navy-900 mb-2">{item.heading}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. ACHIEVEMENTS */}
        <section
          id="achievements"
          style={{ order: getSectionOrder('achievements', 3), display: isSectionVisible('achievements') ? undefined : 'none' }}
          className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-lime/20 text-lime-dark flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">{aboutCms.achievements.badge}</span>
              <h2 className="text-2xl sm:text-3xl font-black text-navy-900">{aboutCms.achievements.heading}</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {aboutCms.achievements.items.map((item: any, index: number) => (
              <div key={index} className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50">
                <span className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold text-sm flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <div>
                  <h4 className="font-bold text-navy-900 text-sm mb-1">{item.heading}</h4>
                  <p className="text-xs text-slate-600">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. MEMBERS INFORMATION */}
        <div
          style={{ order: getSectionOrder('leadership', 4), display: isSectionVisible('leadership') ? undefined : 'none' }}
          className="border-t-2 border-slate-200 pt-16"
        >
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
              {aboutCms.leadership.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-navy-900 tracking-tight mt-1">
              {aboutCms.leadership.heading}
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              {aboutCms.leadership.description}{' '}
              <Link href="/members" className="text-royal-700 underline font-semibold">
                Members Directory
              </Link>).
            </p>
          </div>

          {/* Sub-section A: Office Bearers 2026–2028 */}
          <section
            id="office-bearers"
            style={{ display: isSectionVisible('officeBearers') ? undefined : 'none' }}
            className="mb-16"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200">
              <div>
                {teamName && <h3 className="text-2xl font-black text-navy-900">{teamName}</h3>}
                <p className="text-sm font-semibold text-royal-800 mt-1">{aboutCms.leadership.officeBearersHeading}{tenure ? ` — ${tenure}` : ""}</p>
                <p className="text-xs text-slate-500 mt-1">{aboutCms.leadership.officeBearersDescription}</p>
              </div>
              <span className="self-start sm:self-auto text-xs font-bold px-3 py-1.5 rounded-lg bg-lime/20 text-lime-dark border border-lime/30">
                {tenure ? `${aboutCms.leadership.activeTerm}: ${tenure}` : aboutCms.leadership.officeBearersHeading}
              </span>
            </div>

            {officeBearers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {officeBearers.map((bearer: any, idx: number) => (
                  <OfficeBearerCard key={`${bearer.designation}-${idx}`} bearer={bearer} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                {aboutCms.leadership.unavailable}
              </div>
            )}
          </section>

          {/* Sub-section B: Management Committee 2026–2028 */}
          <section
            id="management-committee"
            style={{ display: isSectionVisible('managementCommittee') ? undefined : 'none' }}
            className="mb-16"
          >
            <div className="mb-6 pb-3 border-b border-slate-200">
              <h3 className="text-2xl font-black text-navy-900">{aboutCms.leadership.committeeHeading}</h3>
              <p className="text-xs text-slate-500">{aboutCms.leadership.committeeDescription}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {managementCommittee.map((mc: any, idx: number) => (
                <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3 shadow-sm">
                  <div className="w-10 h-10 rounded-lg bg-navy-900 text-lime font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-navy-900">{mc.name}</h4>
                    <p className="text-xs font-medium text-royal-700">{mc.role}</p>
                    <p className="text-xs text-slate-500">{mc.company}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Sub-section C: Charter Members */}
          <section
            id="charter-members"
            style={{ display: isSectionVisible('charterMembers') ? undefined : 'none' }}
            className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm"
          >
            <div className="mb-6 pb-3 border-b border-slate-200">
              <h3 className="text-2xl font-black text-navy-900">{aboutCms.leadership.charterHeading}</h3>
              <p className="text-xs text-slate-500">{aboutCms.leadership.charterDescription}</p>
            </div>

            <div className="divide-y divide-slate-100">
              {charterMembers.map((cm: any, idx: number) => (
                <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-lime"></span>
                    <span className="font-bold text-navy-900 text-sm">{cm.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-500">{cm.sector}</span>
                    <span className="font-semibold text-royal-800 bg-royal-50 px-2 py-0.5 rounded">
                      {cm.year}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
