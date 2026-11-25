
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'kn', 'hi', 'ta', 'te'],
  defaultLocale: 'en',
  localePrefix: 'never',
});
