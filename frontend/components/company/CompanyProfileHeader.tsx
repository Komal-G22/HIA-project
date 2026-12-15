'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, MapPin, Pencil, ShieldCheck, Calendar, Users, Globe } from 'lucide-react';
import { shortLocation } from '@/lib/companyLocation';
export { shortLocation } from '@/lib/companyLocation';

export type CompanyProfile = {
  id: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  logo: string | null;
  address: string;
  website: string | null;
  contactEmail: string;
  contactPhone: string;
  productsServices: string;
  description: string;
  overview: string | null;
  gallery: Array<{ url: string; caption: string }>;
  status?: string;
  isPublic?: boolean;
  establishedYear: string | null;
  employeeCount: string | null;
  validUntil?: string | null;
  opportunities?: Array<{
    id: string;
    title: string;
    opportunityType: string;
    location: string;
    employmentType: string;
  }>;
};

export type ProfileTab = { label: string; href: string };

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
};

export function CompanyLogo({ company, size = 'lg' }: { company: Pick<CompanyProfile, 'logo' | 'name'>; size?: 'lg' | 'compact' | 'md' | 'sm' | 'xs' }) {
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const box = size === 'lg' ? 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl text-2xl' : size === 'compact' ? 'w-16 h-16 rounded-xl text-lg' : size === 'md' ? 'w-12 h-12 rounded-xl text-base' : size === 'xs' ? 'w-8 h-8 rounded-md text-xs' : 'w-10 h-10 rounded-lg text-sm';
  const initials = company.name
    .split(/\s+/)
    .filter((word) => /^[a-z0-9]/i.test(word))
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
  return (
    <div
      className={`${box} shrink-0 overflow-hidden border border-slate-200 bg-white shadow-sm flex items-center justify-center`}
    >
      {company.logo && failedLogo !== company.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={company.logo} alt={`${company.name} logo`} className="h-full w-full object-contain p-1.5" onError={() => setFailedLogo(company.logo)} />
      ) : (
        <span className="font-black text-royal-800" aria-hidden="true">
          {initials || <Building2 className="h-8 w-8" />}
        </span>
      )}
    </div>
  );
}

export default function CompanyProfileHeader({
  company,
  canEdit,
  onEdit,
  secondaryAction,
  tabs,
  activeHref,
}: {
  company: CompanyProfile;
  canEdit: boolean;
  onEdit?: () => void;
  /** Shown to visitors who cannot edit, e.g. a "Contact" button. */
  secondaryAction?: React.ReactNode;
  tabs?: ProfileTab[];
  activeHref?: string;
}) {
  const status = company.status || 'ACTIVE';
  const facts = [
    company.address && { icon: MapPin, text: shortLocation(company.address) },
    company.establishedYear && { icon: Calendar, text: `Est. ${company.establishedYear}` },
    company.employeeCount && { icon: Users, text: `${company.employeeCount} employees` },
    company.website && { icon: Globe, text: company.website.replace(/^https?:\/\//, '').replace(/\/$/, '') },
  ].filter(Boolean) as Array<{ icon: typeof MapPin; text: string }>;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Cover strip */}
      <div className="h-24 sm:h-28 bg-gradient-to-r from-navy-900 via-navy-800 to-royal-800 relative">
        <div className="absolute inset-x-0 bottom-0 h-1 bg-lime" />
      </div>

      <div className="px-5 sm:px-8 pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-5 min-w-0">
            <div className="relative z-10 -mt-10 sm:-mt-12 w-fit">
              <CompanyLogo company={company} />
            </div>
            <div className="min-w-0 sm:pb-1 pt-1">
              <h1 className="text-xl sm:text-2xl font-black leading-tight text-navy-900 break-words" data-no-translate="true">
                {company.name}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                {company.membershipNo && (
                  <span
                    className="font-mono font-bold px-2 py-0.5 rounded bg-royal-50 text-royal-800 border border-royal-200"
                    data-no-translate="true"
                  >
                    {company.membershipNo}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded border ${
                    STATUS_STYLE[status] || STATUS_STYLE.ACTIVE
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {status === 'ACTIVE' ? 'Active HIA Member' : status.charAt(0) + status.slice(1).toLowerCase()}
                </span>
                {company.sector && (
                  <span className="font-semibold text-royal-700">{company.sector}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 gap-2 sm:pb-1">
            {canEdit ? (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-2 rounded-full border-2 border-royal-700 bg-white px-5 py-2 text-sm font-bold text-royal-700 hover:bg-royal-50"
              >
                <Pencil className="h-4 w-4" /> Edit Profile
              </button>
            ) : (
              secondaryAction
            )}
          </div>
        </div>

        {facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
            {facts.map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-slate-400" />
                <span data-no-translate="true">{text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {tabs && tabs.length > 0 && (
        <nav className="border-t border-slate-200 px-3 sm:px-6 overflow-x-auto" aria-label="Company sections">
          <ul className="flex min-w-max gap-1">
            {tabs.map((tab) => {
              const active = activeHref === tab.href;
              return (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={active ? 'page' : undefined}
                    className={`block border-b-2 px-3 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-royal-700 text-royal-800'
                        : 'border-transparent text-slate-600 hover:text-navy-900 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </section>
  );
}
