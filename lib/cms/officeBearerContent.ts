export type OfficeBearerBiography = { en: string; kn: string };

export function withOfficeBearerBiography<T extends Record<string, any>>(record: T): T & { biography: OfficeBearerBiography } {
  const savedBiography = record.biography;
  const biography = savedBiography && typeof savedBiography === 'object' && !Array.isArray(savedBiography)
    ? {
        en: typeof savedBiography.en === 'string' ? savedBiography.en : '',
        kn: typeof savedBiography.kn === 'string' ? savedBiography.kn : '',
      }
    : {
        en: typeof record.biographyEn === 'string' ? record.biographyEn : '',
        kn: typeof record.biographyKn === 'string' ? record.biographyKn : '',
      };
  return { ...record, biography };
}

/** Return only a biography authored for the active locale; never show the other language as a substitute. */
export function officeBearerBiographyForLocale(record: unknown, locale: string): string {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return '';
  const value = record as Record<string, unknown>;
  const biography = value.biography;
  if (biography && typeof biography === 'object' && !Array.isArray(biography)) {
    const localized = (biography as Record<string, unknown>)[locale];
    return typeof localized === 'string' ? localized.trim() : '';
  }
  const legacy = locale === 'kn' ? value.biographyKn : value.biographyEn;
  return typeof legacy === 'string' ? legacy.trim() : '';
}

export function officeBearerValueForSave(
  originalValue: unknown,
  teamName: string,
  tenure: string,
  officeBearers: unknown[]
): unknown {
  if (Array.isArray(originalValue)) return officeBearers;
  const envelope = originalValue && typeof originalValue === 'object'
    ? originalValue as Record<string, unknown>
    : {};
  return { ...envelope, teamName, tenure, officeBearers };
}
