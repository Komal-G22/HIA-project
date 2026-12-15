import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { getLocale } from 'next-intl/server';
import prisma from '@/backend/db';
import { CompanyLogo } from '@/frontend/components/company/CompanyProfileHeader';
import { shortLocation } from '@/lib/companyLocation';
import { industryCategoryBySlug } from '@/lib/industryCategories';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = industryCategoryBySlug(slug);
  return { title: category ? `${category.en} | HIA Members` : 'Industry not found' };
}

export default async function IndustryMembersPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const category = industryCategoryBySlug(slug);
  if (!category) notFound();

  const companies = await prisma.company.findMany({
    where: { sector: category.en, status: 'ACTIVE', isPublic: true },
    select: { id: true, name: true, membershipNo: true, sector: true, logo: true, address: true, overview: true, description: true, productsServices: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });

  const title = locale === 'kn' ? category.kn : category.en;
  return <main className="min-h-screen bg-slate-50">
    <header className="border-b-4 border-lime bg-navy-900 py-10 text-white sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Link href="/industries" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white"><ArrowLeft className="h-4 w-4" />{locale === 'kn' ? 'ಎಲ್ಲಾ ಉದ್ಯಮಗಳು' : 'All industries'}</Link>
        <p className="mt-6 text-xs font-bold uppercase tracking-wider text-lime">HIA member directory</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-300">{locale === 'kn' ? category.description.kn : category.description.en}</p>
        <p className="mt-5 text-sm font-semibold">{companies.length} {locale === 'kn' ? 'ಸಾರ್ವಜನಿಕ ಸದಸ್ಯ ಕಂಪನಿಗಳು' : `public member compan${companies.length === 1 ? 'y' : 'ies'}`}</p>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      {companies.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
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
            <Link href={profile} className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-royal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-royal-800">{locale === 'kn' ? 'ಕಂಪನಿ ಪ್ರೊಫೈಲ್ ನೋಡಿ' : 'View Company Profile'}<ArrowRight className="h-4 w-4" /></Link>
          </article>;
        })}
      </div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="font-bold text-navy-900">{locale === 'kn' ? 'ಈ ವರ್ಗದಲ್ಲಿ ಕಂಪನಿಗಳಿಲ್ಲ' : 'No companies listed in this industry yet'}</h2>
        <p className="mt-2 text-sm text-slate-600">{locale === 'kn' ? 'ಸದಸ್ಯರ ವರ್ಗೀಕರಣವನ್ನು ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ.' : 'Member category assignments are reviewed by HIA administrators.'}</p>
      </div>}
    </section>
  </main>;
}
