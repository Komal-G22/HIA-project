import { notFound } from 'next/navigation';
import LeadershipProfileDetailsClient from '@/frontend/components/leadership/LeadershipProfileDetailsClient';
import { LEADERSHIP_CATEGORY_IDS } from '@/lib/cms/leadership';

type PageProps = { params: Promise<{ locale: string; category: string; id: string }> };

export default async function LeadershipProfileDetailsPage({ params }: PageProps) {
  const { locale, category, id } = await params;
  if (category !== 'office_bearers' && !LEADERSHIP_CATEGORY_IDS.includes(category as (typeof LEADERSHIP_CATEGORY_IDS)[number])) {
    notFound();
  }
  return <LeadershipProfileDetailsClient category={category} profileId={id} locale={locale} />;
}
