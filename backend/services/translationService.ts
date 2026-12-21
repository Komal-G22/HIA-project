
import 'server-only';

import { GoogleGenAI } from '@google/genai';
import { createHash } from 'crypto';
import prisma from '../db/client';
import { shouldSkipTranslation } from '@/lib/shared/translationPrivacy';

export type SupportedLanguage = 'en' | 'kn';

export interface TranslationItem {
  key: string;
  text: string;
}

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  kn: 'Kannada'
};

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
console.log('[HIA Translation] Active Gemini model:', MODEL);
let genAI: GoogleGenAI | null = null;
const inFlightTranslations = new Map<
  string,
  {
    promise: Promise<string>;
    resolve: (translation: string) => void;
  }
>();

const HIA_GLOSSARY = `
HIA terminology glossary:
- membership / member: ಸದಸ್ಯತ್ವ / ಸದಸ್ಯ
- applicant / application: ಅರ್ಜಿದಾರ / ಅರ್ಜಿ
- membership application: ಸದಸ್ಯತ್ವ ಅರ್ಜಿ
- approved member: ಅನುಮೋದಿತ ಸದಸ್ಯ
- industrial association: ಕೈಗಾರಿಕಾ ಸಂಘ
- secretariat: ಕಾರ್ಯಾಲಯ
- managing committee: ಕಾರ್ಯನಿರ್ವಾಹಕ ಸಮಿತಿ
- office bearer: ಪದಾಧಿಕಾರಿ
- company / enterprise: ಸಂಸ್ಥೆ
- statutory: ಶಾಸನಬದ್ಧ
- compliance: ಅನುಸರಣೆ
- grievance: ದೂರು
- annual membership fee: ವಾರ್ಷಿಕ ಸದಸ್ಯತ್ವ ಶುಲ್ಕ
- Harohalli: ಹರೋಹಳ್ಳಿ
- Karnataka: ಕರ್ನಾಟಕ
`;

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
  return createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

function isProtectedTranslationText(text: string): boolean {
  return shouldSkipTranslation(text);
}

export function isValidTranslatedText(
  sourceText: string,
  translatedText: string,
  language: SupportedLanguage
): boolean {
  if (!translatedText.trim()) return false;
  if (translatedText.trim() === sourceText.trim()) {
    return isProtectedTranslationText(sourceText);
  }
  if (language === 'kn') {
    if (
      /[A-Za-z]/.test(sourceText) &&
      !isProtectedTranslationText(sourceText) &&
      !/[\u0C80-\u0CFF]/.test(translatedText)
    ) {
      return false;
    }
  }
  return true;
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
    const rows = await prisma.translation.findMany({
      where: { language: 'en', key: { in: items.map((item) => item.key) } },
    });
    const saved = new Map(rows.map((row) => [row.key, row]));
    return Object.fromEntries(items.map((item) => {
      const row = saved.get(item.key);
      const hash = createSourceHash(item.text);
      const override = row && row.sourceHash === hash && row.reviewStatus === 'REVIEWED'
        ? row.reviewedText || row.translatedText
        : item.text;
      return [item.key, override];
    }));
  }

  const uniqueItems = Array.from(
    new Map(items.map((item) => [item.key, item])).values()
  );

  if (uniqueItems.length === 0) return {};

  const englishRows = await prisma.translation.findMany({
    where: { language: 'en', key: { in: uniqueItems.map((item) => item.key) } },
  });
  const englishByKey = new Map(englishRows.map((row) => [row.key, row]));
  const sourceItems = uniqueItems.map((item) => {
    const english = englishByKey.get(item.key);
    const incomingHash = createSourceHash(item.text);
    const sourceText =
      english &&
      english.sourceHash === incomingHash &&
      english.reviewStatus === 'REVIEWED'
        ? english.reviewedText || english.translatedText
        : item.text;
    return { key: item.key, text: sourceText };
  });

  const results: Record<string, string> = {};
  const hashes = new Map(
    sourceItems.map((item) => [item.key, createSourceHash(item.text)])
  );
  const cached = await prisma.translation.findMany({
    where: { language, key: { in: uniqueItems.map((item) => item.key) } },
  });
  const cacheMap = new Map(cached.map((item) => [item.key, item]));
  const translatableItems = sourceItems.filter((item) => {
    if (isProtectedTranslationText(item.text)) {
      const existing = cacheMap.get(item.key);
      const cachedText = existing?.reviewedText || existing?.translatedText || '';
      results[item.key] =
        existing &&
        existing.reviewStatus === 'REVIEWED' &&
        existing.sourceHash === hashes.get(item.key) &&
        isValidTranslatedText(item.text, cachedText, language)
          ? cachedText
          : item.text;
      return false;
    }
    return true;
  });

  if (translatableItems.length === 0) return results;

  const cacheMisses: TranslationItem[] = [];

  for (const item of translatableItems) {
    if (!item.text.trim()) {
      results[item.key] = item.text;
      continue;
    }

    const existing = cacheMap.get(item.key);
    if (existing && existing.reviewStatus !== 'REVIEWED') {
      results[item.key] = item.text;
      continue;
    }

    const cachedText = existing?.reviewStatus === 'REVIEWED'
      ? existing.reviewedText || existing.translatedText
      : '';

    if (
      existing &&
      existing.sourceHash === hashes.get(item.key) &&
      cachedText &&
      isValidTranslatedText(item.text, cachedText, language)
    ) {
      results[item.key] = cachedText;
    } else {
      cacheMisses.push(item);
    }
  }

  const missingItems: TranslationItem[] = [];
  const waitingItems: Array<{
    item: TranslationItem;
    flight: {
      promise: Promise<string>;
      resolve: (translation: string) => void;
    };
  }> = [];
  const ownedFlights = new Map<
    string,
    {
      item: TranslationItem;
      flight: {
        promise: Promise<string>;
        resolve: (translation: string) => void;
      };
    }
  >();

  for (const item of cacheMisses) {
    const flightKey = `${language}:${item.key}:${hashes.get(item.key)}`;
    const activeFlight = inFlightTranslations.get(flightKey);

    if (activeFlight) {
      waitingItems.push({ item, flight: activeFlight });
      continue;
    }

    let resolve!: (translation: string) => void;
    const promise = new Promise<string>((resolvePromise) => {
      resolve = resolvePromise;
    });
    const flight = { promise, resolve };

    inFlightTranslations.set(flightKey, flight);
    ownedFlights.set(flightKey, { item, flight });
    missingItems.push(item);
  }

  try {
    await Promise.all(
      waitingItems.map(async ({ item, flight }) => {
        results[item.key] = await flight.promise;
      })
    );

    // 2. Translate cache misses not already being handled by another request.
    if (missingItems.length > 0) {
      const ai = getGeminiClient();
      const prompt = `
You are a professional multilingual translator for
Harohalli Industrial Association (HIA), Karnataka, India.

Translate every supplied English text into ${LANGUAGE_NAMES[language]}.

Rules:
- Preserve the original meaning and context.
- Use the HIA glossary below consistently.
- Translate like a native Kannada professional; do not use literal or word-for-word wording.
- Preserve company names, personal names, HIA, emails, URLs, dates, numbers, currency, technical identifiers, HTML and Markdown structure.
- For Kannada administrative and industrial terminology, prefer formal and natural Karnataka usage.
- Return the original English text only if the text itself is a proper noun, identifier, code, email, URL, number or cannot naturally be translated.
- Never return an unchanged English sentence as a successful Kannada translation.
- Use natural, fluent and grammatically correct language.
- Do not add explanations.
- Translate every item.
- Never omit an item.
- Return only valid JSON.

${HIA_GLOSSARY}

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
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: MODEL,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        });
        break;
      } catch (error) {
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

        const jitter = Math.random() * 500;
        const delay = Math.pow(2, attempt) * 1000 + jitter;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    const fallbackToSource = () => {
      for (const item of missingItems) {
        results[item.key] = item.text;
      }
    };

    const responseText = response?.text?.trim();
    if (!responseText) {
      console.warn(`[HIA Translation] Gemini translation unavailable for ${language}. Safe English fallback active.`);
      fallbackToSource();
    } else {
      let parsed: {
        translations?: Array<{
          key: string;
          translatedText: string;
        }>;
      } | null = null;

      try {
        parsed = JSON.parse(responseText);
      } catch {
        console.warn(`[HIA Translation] Gemini returned invalid JSON for ${language}. Safe English fallback active.`);
      }

      if (!parsed || !Array.isArray(parsed.translations)) {
        fallbackToSource();
      } else {
        const translatedMap = new Map(
          parsed.translations
            .filter(
              (entry) =>
                entry &&
                typeof entry.key === 'string' &&
                typeof entry.translatedText === 'string'
            )
            .map((entry) => [entry.key, entry.translatedText])
        );
        const validItemsToSave: TranslationItem[] = [];
        const draftsToSave = new Map<string, string>();

        for (const item of missingItems) {
          const translatedText = translatedMap.get(item.key);

          if (
            typeof translatedText === 'string' &&
            isValidTranslatedText(item.text, translatedText, language)
          ) {
            results[item.key] = item.text;
            draftsToSave.set(item.key, translatedText.trim());
            validItemsToSave.push(item);
          } else {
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
                    translatedText: draftsToSave.get(item.key)!,
                    sourceHash: hashes.get(item.key)!,
                    model: MODEL,
                    reviewStatus: 'AUTO',
                  },
                  update: {
                    sourceText: item.text,
                    translatedText: draftsToSave.get(item.key)!,
                    sourceHash: hashes.get(item.key)!,
                    model: MODEL,
                    reviewStatus:
                      cacheMap.get(item.key)?.reviewStatus === 'REVIEWED'
                        ? 'STALE'
                        : 'AUTO',
                  },
                })
              )
            );
          } catch (dbError) {
            console.warn('[HIA Translation] Database cache write failed:', dbError);
          }
        }
      }
    }
    }
  } finally {
    for (const [flightKey, { item, flight }] of ownedFlights) {
      flight.resolve(results[item.key] ?? item.text);
      if (inFlightTranslations.get(flightKey) === flight) {
        inFlightTranslations.delete(flightKey);
      }
    }
  }

  return results;
}

export async function generateTranslationDraft(params: {
  text: string;
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
}): Promise<string> {
  const { text, sourceLanguage, targetLanguage } = params;
  if (sourceLanguage === targetLanguage || !text.trim()) return text;
  if (isProtectedTranslationText(text)) return text;

  const direction = `${LANGUAGE_NAMES[sourceLanguage]} into ${LANGUAGE_NAMES[targetLanguage]}`;
  const prompt = `You are a professional bilingual editor for Harohalli Industrial Association (HIA), Karnataka, India. Translate the supplied content from ${direction}. Use natural, contextually accurate language and preserve the complete meaning, line breaks and formatting. Preserve official names, HIA, email addresses, URLs, phone numbers, dates, times, numbers, currency, technical identifiers and markup unchanged. Prefer commonly understood, grammatically natural Kannada for Kannada output; avoid literal word-for-word phrasing. Return only the translated text, with no explanation.\n\n${HIA_GLOSSARY}\n\nContent:\n${text}`;
  const response = await getGeminiClient().models.generateContent({ model: MODEL, contents: prompt });
  const result = response.text?.trim();
  if (!result) throw new Error('Translation provider returned an empty result.');
  if (targetLanguage === 'kn' && /[A-Za-z]/.test(text) && !/[\u0C80-\u0CFF]/.test(result)) {
    throw new Error('Translation provider did not return a valid Kannada translation.');
  }
  return result;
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
    targetLanguages = ['kn'],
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
