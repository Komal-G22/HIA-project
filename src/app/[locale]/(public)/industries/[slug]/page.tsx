import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getLocale } from 'next-intl/server';
import prisma from '@/backend/db';
import IndustryCompanyDirectory from '@/frontend/components/industry/IndustryCompanyDirectory';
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
      {companies.length ? <IndustryCompanyDirectory companies={companies} title={title} locale={locale} /> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="font-bold text-navy-900">{locale === 'kn' ? 'ಈ ವರ್ಗದಲ್ಲಿ ಕಂಪನಿಗಳಿಲ್ಲ' : 'No companies listed in this industry yet'}</h2>
        <p className="mt-2 text-sm text-slate-600">{locale === 'kn' ? 'ಸದಸ್ಯರ ವರ್ಗೀಕರಣವನ್ನು ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ.' : 'Member category assignments are reviewed by HIA administrators.'}</p>
      </div>}
    </section>
  </main>;
}
