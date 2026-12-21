
import { setRequestLocale } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { redirect } from 'next/navigation';

import { routing } from '@/i18n/routing';
import Navbar from '@/frontend/components/layout/Navbar';
import Footer from '@/frontend/components/layout/Footer';
import { VisualEditor } from '@/frontend/components/cms/VisualEditor';

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    redirect('/');
  }

  setRequestLocale(locale);

  return (
    <VisualEditor>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </VisualEditor>
  );
}
