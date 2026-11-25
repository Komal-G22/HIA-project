
import 'server-only';

import { GoogleGenAI } from '@google/genai';
import { createHash } from 'crypto';
import prisma from '../db/client';

export type SupportedLanguage = 'en' | 'kn' | 'hi' | 'ta' | 'te';

export interface TranslationItem {
  key: string;
  text: string;
}

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  kn: 'Kannada',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
};

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
console.log('[HIA Translation] Active Gemini model:', MODEL);
let genAI: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  if (!genAI) {
    genAI = new GoogleGenAI({ apiKey });
  }

  return genAI;
}

function createSourceHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export function isSupportedLanguage(
  language: string
): language is SupportedLanguage {
  return Object.prototype.hasOwnProperty.call(LANGUAGE_NAMES, language);
}

export async function translateBatch(params: {
  items: TranslationItem[];
  language: SupportedLanguage;
}): Promise<Record<string, string>> {
  const { items, language } = params;

  if (language === 'en') {
    return Object.fromEntries(items.map((item) => [item.key, item.text]));
  }

  const uniqueItems = Array.from(
    new Map(items.map((item) => [item.key, item])).values()
  );

  if (uniqueItems.length === 0) return {};

  const hashes = new Map(
    uniqueItems.map((item) => [item.key, createSourceHash(item.text)])
  );

  // 1. Retrieve all existing translations in one database query.
  const cached = await prisma.translation.findMany({
    where: {
      language,
      key: { in: uniqueItems.map((item) => item.key) },
    },
  });

  const cacheMap = new Map(cached.map((item) => [item.key, item]));

  const results: Record<string, string> = {};
  const missingItems: TranslationItem[] = [];

  for (const item of uniqueItems) {
    if (!item.text.trim()) {
      results[item.key] = item.text;
      continue;
    }

    const existing = cacheMap.get(item.key);

    if (existing && existing.sourceHash === hashes.get(item.key)) {
      results[item.key] = existing.translatedText;
    } else {
      missingItems.push(item);
    }
  }

  // 2. Translate all cache misses in one Gemini request.
  if (missingItems.length > 0) {
    const ai = getGeminiClient();

    const prompt = `
You are a professional multilingual translator for
Harohalli Industrial Association (HIA), Karnataka, India.

Translate every supplied English text into ${LANGUAGE_NAMES[language]}.

Rules:
- Preserve the original meaning and context.
- Use natural, fluent and grammatically correct language.
- Preserve names, numbers, dates, URLs and email addresses.
- Preserve placeholders and programming syntax.
- Do not add explanations.
- Translate every item.
- Never omit an item.
- Return only valid JSON.

Return this exact structure:
{
  "translations": [
    {
      "key": "original-key",
      "translatedText": "translated text"
    }
  ]
}

English source items:
${JSON.stringify(missingItems)}
`;

    let response;
    let lastError: unknown;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: MODEL,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });

        break;
      } catch (error) {
        lastError = error;

        const message =
          error instanceof Error ? error.message : String(error);

        const isTemporary =
          message.includes('503') ||
          message.includes('UNAVAILABLE') ||
          message.includes('429') ||
          message.includes('RESOURCE_EXHAUSTED');

        if (!isTemporary || attempt === 3) {
          console.warn(`[HIA Translation] Gemini attempt ${attempt} failed: ${message}`);
          break;
        }

        // Exponential backoff with jitter
        const jitter = Math.random() * 500;
        const delay = Math.pow(2, attempt) * 1000 + jitter;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    if (!response) {
      console.warn(`[HIA Translation] Gemini translation unavailable for ${language}. Safe English fallback active.`);
      for (const item of missingItems) {
        results[item.key] = item.text;
      }
      return results;
    }

    const responseText = response.text?.trim();

    if (!responseText) {
      console.warn(`[HIA Translation] Gemini returned empty response for ${language}. Safe English fallback active.`);
      for (const item of missingItems) {
        results[item.key] = item.text;
      }
      return results;
    }

    let parsed: {
      translations?: Array<{
        key: string;
        translatedText: string;
      }>;
    };

    try {
      parsed = JSON.parse(responseText);
    } catch {
      console.warn(`[HIA Translation] Gemini returned invalid JSON for ${language}. Safe English fallback active.`);
      for (const item of missingItems) {
        results[item.key] = item.text;
      }
      return results;
    }

    const translatedMap = new Map(
      (parsed.translations || []).map((item) => [
        item.key,
        item.translatedText,
      ])
    );

    // 3. Verify and map each translation, falling back to English if individual key missed.
    const validItemsToSave: TranslationItem[] = [];

    for (const item of missingItems) {
      const translatedText = translatedMap.get(item.key);

      if (
        typeof translatedText === 'string' &&
        translatedText.trim().length > 0
      ) {
        results[item.key] = translatedText.trim();
        validItemsToSave.push(item);
      } else {
        // Safe fallback to original English text
        results[item.key] = item.text;
      }
    }

    if (validItemsToSave.length > 0) {
      try {
        await prisma.$transaction(
          validItemsToSave.map((item) =>
            prisma.translation.upsert({
              where: {
                key_language: {
                  key: item.key,
                  language,
                },
              },
              create: {
                key: item.key,
                language,
                sourceText: item.text,
                translatedText: results[item.key],
                sourceHash: hashes.get(item.key)!,
                model: MODEL,
              },
              update: {
                sourceText: item.text,
                translatedText: results[item.key],
                sourceHash: hashes.get(item.key)!,
                model: MODEL,
              },
            })
          )
        );
      } catch (dbError) {
        console.warn(`[HIA Translation] Database cache write failed:`, dbError);
      }
    }
  }

  return results;
}

// Pre-translate dynamic content into supported Indian languages in the background.
export async function pretranslateContent(params: {
  entityType: string;
  entityId: string;
  fields: Record<string, string>;
  targetLanguages?: SupportedLanguage[];
}): Promise<{ success: boolean; count: number }> {
  const {
    entityType,
    entityId,
    fields,
    targetLanguages = ['kn', 'hi', 'ta', 'te'],
  } = params;

  const items: TranslationItem[] = [];
  for (const [field, text] of Object.entries(fields)) {
    if (text && typeof text === 'string' && text.trim()) {
      items.push({
        key: `${entityType}:${entityId}:${field}`,
        text: text.trim(),
      });
    }
  }

  if (items.length === 0) return { success: true, count: 0 };

  let totalTranslated = 0;
  for (const lang of targetLanguages) {
    if (lang === 'en') continue;
    try {
      await translateBatch({ items, language: lang });
      totalTranslated += items.length;
    } catch (err) {
      console.warn(
        `[HIA Pretranslate] Background pre-translation failed for ${lang}:`,
        err
      );
    }
  }

  return { success: true, count: totalTranslated };
}

// Clean up orphaned translation records when an entity is deleted.
export async function deleteEntityTranslations(
  entityType: string,
  entityId: string
): Promise<number> {
  try {
    const prefix = `${entityType}:${entityId}:`;
    const result = await prisma.translation.deleteMany({
      where: {
        key: {
          startsWith: prefix,
        },
      },
    });
    return result.count;
  } catch (error) {
    console.warn(
      `[HIA Translation] Failed to delete translations for ${entityType}:${entityId}:`,
      error
    );
    return 0;
  }
}

// Retain the original single-text function for compatibility.
export async function translateText(params: {
  key: string;
  text: string;
  language: SupportedLanguage;
}): Promise<string> {
  const result = await translateBatch({
    items: [{ key: params.key, text: params.text }],
    language: params.language,
  });

  return result[params.key];
}
