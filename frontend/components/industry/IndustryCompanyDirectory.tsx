'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, LayoutGrid, List, MapPin } from 'lucide-react';
import { CompanyLogo } from '@/frontend/components/company/CompanyProfileHeader';
import { shortLocation } from '@/lib/companyLocation';

type IndustryCompany = {
  id: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  logo: string | null;
  address: string;
  overview: string | null;
  description: string;
  productsServices: string;
};

type ViewMode = 'list' | 'grid';
const STORAGE_KEY = 'hia-industry-directory-view';

export default function IndustryCompanyDirectory({
  companies,
  title,
  locale,
}: {
  companies: IndustryCompany[];
  title: string;
  locale: string;
}) {
  const [view, setView] = useState<ViewMode>('list');
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const savedView = window.localStorage.getItem(STORAGE_KEY);
      if (savedView === 'list' || savedView === 'grid') setView(savedView);
    } catch {
      // Keep the default list view when browser storage is unavailable.
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, view);
    } catch {
      // The view toggle remains usable when browser storage is unavailable.
    }
  }, [storageReady, view]);

  const profileLabel = locale === 'kn' ? 'ಕಂಪನಿ ಪ್ರೊಫೈಲ್ ನೋಡಿ' : 'View Company Profile';
  const listLabel = locale === 'kn' ? 'ಪಟ್ಟಿ ವೀಕ್ಷಣೆ' : 'List view';
  const gridLabel = locale === 'kn' ? 'ಗ್ರಿಡ್ ವೀಕ್ಷಣೆ' : 'Grid view';

  return (
    <>
      <div className="mb-4 flex justify-end">
        <div className="inline-flex gap-2" role="group" aria-label={locale === 'kn' ? 'ಕಂಪನಿ ವೀಕ್ಷಣೆ ಆಯ್ಕೆಮಾಡಿ' : 'Choose company view'}>
          <button
            type="button"
            title="List view"
            aria-label="List view"
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${view === 'list' ? 'border-royal-700 bg-royal-50 text-royal-800' : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400 hover:text-slate-700'}`}
          >
            <List className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">{listLabel}</span>
          </button>
          <button
            type="button"
            title="Grid view"
            aria-label="Grid view"
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${view === 'grid' ? 'border-royal-700 bg-royal-50 text-royal-800' : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400 hover:text-slate-700'}`}
          >
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">{gridLabel}</span>
          </button>
        </div>
      </div>

      {view === 'list' ? (
        <div className="space-y-3">
          {companies.map((company) => {
            const profile = `/members/${encodeURIComponent(company.membershipNo || company.id)}`;
            return (
              <article key={company.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:p-5">
                <CompanyLogo company={company} size="md" />
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-base font-bold text-navy-900" data-no-translate="true">{company.name}</h2>
                  {company.membershipNo && <p className="mt-1 font-mono text-xs font-semibold text-royal-800" data-no-translate="true">{company.membershipNo}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    <span className="font-semibold text-royal-800">{title}</span>
                    {company.address && <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-600"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="break-words" data-no-translate="true">{shortLocation(company.address)}</span></span>}
                  </div>
                </div>
                <Link href={profile} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-royal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-royal-800 sm:ml-auto">
                  {profileLabel}<ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {companies.map((company) => {
            const summary = company.overview?.trim() || company.description?.trim() || company.productsServices?.trim();
            const profile = `/members/${encodeURIComponent(company.membershipNo || company.id)}`;
            return <article key={company.id} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <CompanyLogo company={company} size="md" />
                <div className="min-w-0">
                  <h2 className="break-words font-bold text-navy-900" data-no-translate="true">{company.name}</h2>
                  {company.membershipNo && <span className="mt-1 inline-block rounded bg-royal-50 px-2 py-0.5 font-mono text-[10px] font-bold text-royal-800" data-no-translate="true">{company.membershipNo}</span>}
                </div>
              </div>
              <p className="mt-4 text-xs font-semibold text-royal-800">{title}</p>
              {summary && <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">{summary}</p>}
              {!summary && <div className="flex-1" />}
              {company.address && <p className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate" data-no-translate="true">{shortLocation(company.address)}</span></p>}
              <Link href={profile} className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-royal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-royal-800">{profileLabel}<ArrowRight className="h-4 w-4" /></Link>
            </article>;
          })}
        </div>
      )}
    </>
  );
}
