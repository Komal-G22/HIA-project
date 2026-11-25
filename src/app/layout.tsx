import '@/frontend/styles/globals.css';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';

import { LanguageProvider, Language } from './providers/LanguageProvider';
import AutoTranslate from './providers/AutoTranslate';

const SUPPORTED_LANGUAGES: Language[] = ['en', 'kn', 'hi', 'ta', 'te'];

export const metadata: Metadata = {
  title: 'Harohalli Industrial Association (HIA)',
  description:
    'Official portal of Harohalli Industrial Association, Harohalli Industrial Area, Karnataka.',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('NEXT_LOCALE')?.value as Language | undefined;
  const initialLanguage: Language = (rawLocale && SUPPORTED_LANGUAGES.includes(rawLocale))
    ? rawLocale
    : 'en';

  return (
    <html lang={initialLanguage}>
      <body className="min-h-screen flex flex-col bg-white text-slate-800 antialiased">
        <LanguageProvider initialLanguage={initialLanguage}>
          <AutoTranslate />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
