'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import { useLocale } from 'next-intl';
import { ABOUT_PAGE_DEFAULTS } from '@/lib/cms/siteContentDefaults';
import { contentWithFallback } from '@/lib/cms/contentFallback';
import { LEADERSHIP_CATEGORY_IDS, type LeadershipCategoryId } from '@/lib/cms/leadership';
import { officeBearerBiographyForLocale } from '@/lib/cms/officeBearerContent';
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

function OfficeBearerCard({ bearer, locale }: { bearer: any; locale: string }) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const photoUrl = typeof bearer.image === 'string' ? bearer.image.trim() : '';
  const imageFailed = photoUrl !== '' && failedPhotoUrl === photoUrl;
  const biography = officeBearerBiographyForLocale(bearer, locale);

  return (
    <article className="flex h-full flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="mb-4 h-28 w-28 shrink-0 overflow-hidden rounded-full border-[3px] border-royal-700 bg-slate-100 shadow-md">
        {photoUrl && !imageFailed ? (
          <img
            src={photoUrl}
            alt={`Official portrait of ${bearer.name}`}
            className="h-full w-full object-contain p-2"
            onError={() => setFailedPhotoUrl(photoUrl)}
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
      <h4 className="mb-2 font-bold leading-tight text-navy-900">{bearer.name}</h4>
      <span className="inline-block px-3 py-1 rounded-full bg-royal-50 text-royal-800 text-xs font-bold">
        {bearer.designation}
      </span>
      {biography && <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-slate-600">{biography}</p>}
    </article>
  );
}

const LEADERSHIP_CATEGORY_COPY: Record<LeadershipCategoryId, { en: string; kn: string }> = {
  key_people: { en: 'Key People', kn: 'ಪ್ರಮುಖ ವ್ಯಕ್ತಿಗಳು' },
  previous_leaders: { en: 'Previous Leaders of HIA', kn: 'HIAಯ ಹಿಂದಿನ ನಾಯಕರು' },
  management_committee: { en: 'Management Committee (2026–2028)', kn: 'ನಿರ್ವಹಣಾ ಸಮಿತಿ (2026–2028)' },
  advisory_team: { en: 'Advisory Team', kn: 'ಸಲಹಾ ತಂಡ' },
};
function LeadershipMemberCard({ member, locale }: { member: any; locale: string }) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const photoUrl = typeof member.photoUrl === 'string' ? member.photoUrl : '';
  const imageFailed = Boolean(photoUrl && failedPhotoUrl === photoUrl);
  const biography = typeof member.biography === 'string' ? member.biography.trim() : '';
  return (
    <article className="flex h-full flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="mb-5 h-28 w-28 shrink-0 overflow-hidden rounded-full border-[3px] border-royal-700 bg-slate-100 shadow-md">
        {photoUrl && !imageFailed ? (
          <img src={photoUrl} alt={`Portrait of ${member.name}`} className="h-full w-full object-contain p-2" onError={() => setFailedPhotoUrl(photoUrl)} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200 text-slate-500" role="img" aria-label={locale === 'kn' ? `${member.name} ಅವರ ಛಾಯಾಚಿತ್ರ ಲಭ್ಯವಿಲ್ಲ` : `Photograph not available for ${member.name}`}>
            <UserRound className="h-12 w-12" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <h4 className="mb-2 text-base font-bold leading-tight text-navy-900">{member.name}</h4>
      <span className="inline-block rounded-full bg-royal-50 px-3 py-1 text-xs font-bold text-royal-800">{member.designation}</span>
      {biography && <p className="mt-4 text-sm leading-relaxed text-slate-600">{biography}</p>}
    </article>
  );
}

function mergeAboutContent(saved: any, locale: string) {
  const localized =
    saved && typeof saved === 'object' && saved[locale] && typeof saved[locale] === 'object'
      ? saved[locale]
      : saved;
  return contentWithFallback(ABOUT_PAGE_DEFAULTS, localized);
}

export default function AboutPage() {
  const locale = useLocale();
  const [teamName, setTeamName] = useState('Team Sankalana');
  const [tenure, setTenure] = useState('2026–2028');
  const [officeBearers, setOfficeBearers] = useState<any[]>([]);
  const [charterMembers, setCharterMembers] = useState<any[]>([]);
  const [leadershipCategories, setLeadershipCategories] = useState<Record<string, any>>({});
  const [aboutCms, setAboutCms] = useState<any>(() => mergeAboutContent({}, locale));

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [res, leadershipRes] = await Promise.all([
          fetch('/api/content', { cache: 'no-store' }),
          fetch(`/api/leadership?locale=${locale}`, { cache: 'no-store' }),
        ]);
        const data = await res.json();
        if (leadershipRes.ok) {
          const leadershipData = await leadershipRes.json();
          setLeadershipCategories(leadershipData.categories || {});
        }

        if (data.contents) {
          const bearerContent = data.contents.office_bearers_2026_2028;
          if (Array.isArray(bearerContent)) {
            setOfficeBearers(bearerContent);
          } else if (bearerContent && Array.isArray(bearerContent.officeBearers)) {
            setTeamName(bearerContent.teamName || 'Team Sankalana');
            setTenure(bearerContent.tenure || '2026–2028');
            setOfficeBearers(bearerContent.officeBearers);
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
                      <SafeImage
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
          {LEADERSHIP_CATEGORY_IDS.filter((id) => id !== 'management_committee').map((id) => (
            <a key={id} href={`#leadership-${id.replace(/_/g, '-')}`} className="whitespace-nowrap py-1 text-slate-600 hover:text-royal-800">
              {LEADERSHIP_CATEGORY_COPY[id][locale === 'kn' ? 'kn' : 'en']}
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
                <h3 className="text-2xl font-black text-navy-900">{teamName}</h3>
                <p className="text-sm font-semibold text-royal-800 mt-1">{aboutCms.leadership.officeBearersHeading} — {tenure}</p>
                <p className="text-xs text-slate-500 mt-1">{aboutCms.leadership.officeBearersDescription}</p>
              </div>
              <span className="self-start sm:self-auto text-xs font-bold px-3 py-1.5 rounded-lg bg-lime/20 text-lime-dark border border-lime/30">
                {aboutCms.leadership.activeTerm}: {tenure}
              </span>
            </div>

            {officeBearers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {officeBearers.map((bearer: any, idx: number) => (
                  <OfficeBearerCard key={`${bearer.designation}-${idx}`} bearer={bearer} locale={locale} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                {aboutCms.leadership.unavailable}
              </div>
            )}
          </section>

          {/* Leadership categories are independently stored in the existing SiteContent CMS. */}
          {LEADERSHIP_CATEGORY_IDS.map((categoryId) => {
            const category = leadershipCategories[categoryId] || { description: '', members: [] };
            const title = LEADERSHIP_CATEGORY_COPY[categoryId][locale === 'kn' ? 'kn' : 'en'];
            const members = Array.isArray(category.members) ? category.members : [];
            return (
              <section
                key={categoryId}
                id={categoryId === 'management_committee' ? 'management-committee' : `leadership-${categoryId.replace(/_/g, '-')}`}
                style={categoryId === 'management_committee' ? { display: isSectionVisible('managementCommittee') ? undefined : 'none' } : undefined}
                className="mb-16"
              >
                <div className="mb-6 border-b border-slate-200 pb-3">
                  <h3 className="text-2xl font-black text-navy-900">{title}</h3>
                  {category.description && <p className="mt-1 text-sm text-slate-600">{category.description}</p>}
                </div>
                {members.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {members.map((member: any) => <LeadershipMemberCard key={member.id} member={member} locale={locale} />)}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">
                    {locale === 'kn' ? 'ಈ ವಿಭಾಗದ ವಿವರಗಳನ್ನು ಶೀಘ್ರದಲ್ಲೇ ಪ್ರಕಟಿಸಲಾಗುತ್ತದೆ.' : 'No members have been published in this section yet.'}
                  </div>
                )}
              </section>
            );
          })}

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
