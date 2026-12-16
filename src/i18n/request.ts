import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from './routing';
import { getPublicMessageCatalog } from '@/lib/cms/loadPublicMessages';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;
  const messages = await getPublicMessageCatalog();

  return {
    locale,
    timeZone: 'Asia/Kolkata',
    messages: messages[locale as 'en' | 'kn'],
  };
});
