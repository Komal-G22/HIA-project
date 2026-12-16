'use client';

import { NextIntlClientProvider } from 'next-intl';
import { useLanguage } from './LanguageProvider';
import type { Language } from './LanguageProvider';

type IntlMessages = { [key: string]: string | IntlMessages };

export default function IntlProvider({
  children,
  messagesByLocale,
}: {
  children: React.ReactNode;
  messagesByLocale: Record<Language, IntlMessages>;
}) {
  const { language } = useLanguage();
  const messages = messagesByLocale[language];

  return (
    <NextIntlClientProvider locale={language} messages={messages} timeZone="Asia/Kolkata">
      {children}
    </NextIntlClientProvider>
  );
}
