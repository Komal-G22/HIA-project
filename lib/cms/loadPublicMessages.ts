import 'server-only';

import { cache } from 'react';
import prisma from '@/backend/db';
import enMessages from '@/messages/en.json';
import knMessages from '@/messages/kn.json';

const BASE_MESSAGES = { en: enMessages, kn: knMessages };
const EDITABLE_NAMESPACES = ['navigation', 'footer', 'home'] as const;

type MessageObject = { [key: string]: string | MessageObject };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function mergeEditableMessages(
  base: string | MessageObject,
  override: unknown
): string | MessageObject {
  if (typeof base === 'string') {
    return typeof override === 'string' && override.length <= 20_000 ? override : base;
  }
  if (!isRecord(override)) return base;

  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => [
      key,
      mergeEditableMessages(value, override[key]),
    ])
  ) as MessageObject;
}

export const getPublicMessageCatalog = cache(async () => {
  try {
    const record = await prisma.siteContent.findUnique({
      where: { key: 'website_messages' },
    });
    if (!record?.isPublished) return BASE_MESSAGES;

    const stored: unknown = JSON.parse(record.value);
    if (!isRecord(stored)) return BASE_MESSAGES;

    const catalog: Record<'en' | 'kn', MessageObject> = {
      en: { ...enMessages },
      kn: { ...knMessages },
    };

    for (const locale of ['en', 'kn'] as const) {
      const localized = stored[locale];
      if (!isRecord(localized)) continue;
      const nextMessages: MessageObject = { ...catalog[locale] };
      for (const namespace of EDITABLE_NAMESPACES) {
        nextMessages[namespace] = mergeEditableMessages(
          catalog[locale][namespace],
          localized[namespace]
        );
      }
      catalog[locale] = nextMessages;
    }

    return catalog;
  } catch (error) {
    console.warn('[HIA CMS] Public message overrides could not be loaded:', error);
    return BASE_MESSAGES;
  }
});
