'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { ArrowLeft, Award, BriefcaseBusiness, GraduationCap, UserRound } from 'lucide-react';
import ProfilePhoto from '@/frontend/components/common/ProfilePhoto';

type Copy = {
  back: string;
  biography: string;
  background: string;
  education: string;
  achievements: string;
  organization: string;
  notFound: string;
  loading: string;
  officeBearers: string;
  keyPeople: string;
  previousLeaders: string;
  managementCommittee: string;
  advisoryTeam: string;
};

const COPY: Record<string, Copy> = {
  en: {
    back: 'Back to Who We Are', biography: 'Biography', background: 'Professional Background',
    education: 'Education & Qualifications', achievements: 'Achievements', organization: 'Organization',
    notFound: 'This leadership profile is unavailable or is not published.', loading: 'Loading profile…',
    officeBearers: 'Office Bearers', keyPeople: 'Key People', previousLeaders: 'Previous Leaders of HIA',
    managementCommittee: 'Management Committee', advisoryTeam: 'Advisory Team',
  },
  kn: {
    back: 'ನಮ್ಮ ಬಗ್ಗೆ ಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ', biography: 'ಜೀವನಚರಿತ್ರೆ', background: 'ವೃತ್ತಿಪರ ಹಿನ್ನೆಲೆ',
    education: 'ಶಿಕ್ಷಣ ಮತ್ತು ಅರ್ಹತೆಗಳು', achievements: 'ಸಾಧನೆಗಳು', organization: 'ಸಂಸ್ಥೆ',
    notFound: 'ಈ ನಾಯಕತ್ವ ಪ್ರೊಫೈಲ್ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಪ್ರಕಟಿಸಲಾಗಿಲ್ಲ.', loading: 'ಪ್ರೊಫೈಲ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ…',
    officeBearers: 'ಪದಾಧಿಕಾರಿಗಳು', keyPeople: 'ಪ್ರಮುಖ ವ್ಯಕ್ತಿಗಳು', previousLeaders: 'ಹಿಂದಿನ ನಾಯಕರು',
    managementCommittee: 'ನಿರ್ವಹಣಾ ಸಮಿತಿ', advisoryTeam: 'ಸಲಹಾ ತಂಡ',
  },
};

function localizedValue(value: unknown, locale: string): string {
  if (typeof value === 'string') return value.trim();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return '';
  const record = value as Record<string, unknown>;
  const localized = record[locale];
  if (typeof localized === 'string' && localized.trim()) return localized.trim();
  for (const fallback of ['en', 'kn']) {
    const text = record[fallback];
    if (typeof text === 'string' && text.trim()) return text.trim();
  }
  return '';
}

function DetailSection({ title, value, icon }: { title: string; value: string; icon: ReactNode }) {
  if (!value) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-3 flex items-center gap-2 text-royal-800">
        {icon}
        <h2 className="text-sm font-bold text-navy-900">{title}</h2>
      </div>
      <p className="whitespace-pre-line text-sm leading-7 text-slate-600">{value}</p>
    </section>
  );
}

export default function LeadershipProfileDetailsClient({
  category,
  profileId,
  locale,
}: {
  category: string;
  profileId: string;
  locale: string;
}) {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [categoryTitle, setCategoryTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const copy = COPY[locale] || COPY.en;
  const base = '/about';

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        if (category === 'office_bearers') {
          const response = await fetch('/api/content?key=office_bearers_2026_2028', { cache: 'no-store' });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || copy.notFound);
          const saved = result.content;
          const members = Array.isArray(saved) ? saved : saved?.officeBearers;
          const match = Array.isArray(members) ? members.find((member: any) => member?.id === profileId) : null;
          if (active) {
            setProfile(match || null);
            setCategoryTitle(copy.officeBearers);
          }
        } else {
          const response = await fetch(`/api/leadership?locale=${encodeURIComponent(locale)}`, { cache: 'no-store' });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || copy.notFound);
          const selected = result.categories?.[category];
          const match = Array.isArray(selected?.members)
            ? selected.members.find((member: any) => member?.id === profileId)
            : null;
          if (active) {
            setProfile(match || null);
            setCategoryTitle('');
          }
        }
      } catch {
        if (active) setProfile(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadProfile();
    return () => { active = false; };
  }, [category, profileId, locale, copy.notFound, copy.officeBearers]);

  const categoryLabel = categoryTitle || ({
    office_bearers: copy.officeBearers,
    key_people: copy.keyPeople,
    previous_leaders: copy.previousLeaders,
    management_committee: copy.managementCommittee,
    advisory_team: copy.advisoryTeam,
  } as Record<string, string>)[category] || '';

  if (loading) {
    return <main className="flex min-h-[50vh] items-center justify-center bg-slate-50 px-4"><p role="status" className="text-sm font-semibold text-slate-500">{copy.loading}</p></main>;
  }

  if (!profile) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <UserRound className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <h1 className="text-xl font-black text-navy-900">{copy.notFound}</h1>
          <Link href={base} locale={locale as 'en' | 'kn'} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-royal-900">
            <ArrowLeft className="h-4 w-4" /> {copy.back}
          </Link>
        </div>
      </main>
    );
  }

  const name = typeof profile.name === 'string' ? profile.name : '';
  const designation = typeof profile.designation === 'string' ? profile.designation : '';
  const photo = typeof profile.photoUrl === 'string' ? profile.photoUrl : typeof profile.image === 'string' ? profile.image : '';
  const biography = localizedValue(profile.biography, locale);
  const background = localizedValue(profile.professionalBackground, locale);
  const education = localizedValue(profile.education, locale);
  const achievements = localizedValue(profile.achievements, locale);
  const organization = localizedValue(profile.company, locale);

  return (
    <main className="min-h-screen bg-slate-50 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        <Link href={base} locale={locale as 'en' | 'kn'} className="inline-flex items-center gap-2 text-sm font-bold text-royal-800 hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" /> {copy.back}
        </Link>
        <section className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center sm:p-9">
          <ProfilePhoto src={photo} name={name} size="lg" className="mx-auto border-[3px] border-royal-700 shadow-md sm:mx-0" />
          <div className="min-w-0 text-center sm:text-left">
            {categoryLabel && <p className="text-xs font-bold uppercase tracking-wider text-royal-800">{categoryLabel}</p>}
            <h1 className="mt-2 break-words text-2xl font-black text-navy-900 sm:text-3xl">{name}</h1>
            {designation && <p className="mt-3 inline-flex rounded-full bg-royal-50 px-4 py-1.5 text-sm font-bold text-royal-800">{designation}</p>}
            {organization && <p className="mt-3 text-sm text-slate-600">{copy.organization}: {organization}</p>}
          </div>
        </section>
        <div className="grid gap-4 md:grid-cols-2">
          <DetailSection title={copy.biography} value={biography} icon={<UserRound className="h-4 w-4" />} />
          <DetailSection title={copy.background} value={background} icon={<BriefcaseBusiness className="h-4 w-4" />} />
          <DetailSection title={copy.education} value={education} icon={<GraduationCap className="h-4 w-4" />} />
          <DetailSection title={copy.achievements} value={achievements} icon={<Award className="h-4 w-4" />} />
        </div>
      </div>
    </main>
  );
}
