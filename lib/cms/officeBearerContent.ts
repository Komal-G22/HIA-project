export type OfficeBearerBiography = { en: string; kn: string };
export type OfficeBearerLocalizedDetails = { en: string; kn: string };

function localizedDetails(value: unknown): OfficeBearerLocalizedDetails {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { en: '', kn: '' };
  const localized = value as Record<string, unknown>;
  return {
    en: typeof localized.en === 'string' ? localized.en : '',
    kn: typeof localized.kn === 'string' ? localized.kn : '',
  };
}

export function withOfficeBearerBiography<T extends Record<string, any>>(record: T): T & { biography: OfficeBearerBiography } {
  const savedBiography = record.biography;
  const biography = savedBiography && typeof savedBiography === 'object' && !Array.isArray(savedBiography)
    ? {
        en: typeof savedBiography.en === 'string' ? savedBiography.en : '',
        kn: typeof savedBiography.kn === 'string' ? savedBiography.kn : '',
      }
    : typeof savedBiography === 'string'
      ? { en: savedBiography, kn: '' }
      : {
        en: typeof record.biographyEn === 'string' ? record.biographyEn : '',
        kn: typeof record.biographyKn === 'string' ? record.biographyKn : '',
      };
  return { ...record, biography };
}

function slugPart(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : '';
}

export function officeBearerProfileId(record: Record<string, any>, index = 0): string {
  if (typeof record.id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(record.id.trim())) return record.id.trim();
  const identity = [slugPart(record.name), slugPart(record.designation)].filter(Boolean).join('-');
  return `office-${identity || `profile-${index + 1}`}`;
}

export function withOfficeBearerProfileDetails<T extends Record<string, any>>(record: T, index = 0) {
  const normalized = withOfficeBearerBiography(record);
  return {
    ...normalized,
    id: officeBearerProfileId(record, index),
    professionalBackground: localizedDetails(record.professionalBackground),
    education: localizedDetails(record.education),
    achievements: localizedDetails(record.achievements),
    // Existing office bearers remain public unless an administrator explicitly unpublishes them.
    isPublished: typeof record.isPublished === 'boolean' ? record.isPublished : true,
  };
}

export function officeBearerProfiles(records: unknown[]): ReturnType<typeof withOfficeBearerProfileDetails>[] {
  const seen = new Set<string>();
  return records.map((record, index) => {
    const item = record && typeof record === 'object' && !Array.isArray(record)
      ? record as Record<string, any>
      : {};
    const baseId = officeBearerProfileId(item, index);
    const id = seen.has(baseId) ? `${baseId}-${index + 1}` : baseId;
    seen.add(id);
    return withOfficeBearerProfileDetails({ ...item, id }, index);
  });
}

/** Public CMS responses expose published leadership fields only. */
export function officeBearerValueForPublic(value: unknown): unknown {
  const isArray = Array.isArray(value);
  const envelope = value && typeof value === 'object' && !isArray
    ? value as Record<string, unknown>
    : null;
  const members = isArray
    ? value as unknown[]
    : envelope && Array.isArray(envelope.officeBearers)
      ? envelope.officeBearers
      : null;
  if (!members) return null;

  const normalizedMembers = officeBearerProfiles(members);
  const explicitIds = members.map((record) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
    const id = (record as Record<string, unknown>).id;
    return typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id.trim()) ? id.trim() : null;
  });
  const idCounts = new Map<string, number>();
  for (const id of explicitIds) {
    if (id) idCounts.set(id, (idCounts.get(id) || 0) + 1);
  }
  const published = normalizedMembers
    .map((member, index) => ({ member, explicitId: explicitIds[index] }))
    .filter(({ member }) => member.isPublished)
    .map(({ member, explicitId }) => {
      const raw = member as Record<string, unknown>;
      const photo = typeof raw.image === 'string' && raw.image.trim()
        ? raw.image.trim()
        : typeof raw.photoUrl === 'string'
          ? raw.photoUrl.trim()
          : '';
      const company = typeof raw.company === 'string'
        ? raw.company.trim()
        : raw.company && typeof raw.company === 'object'
          ? localizedDetails(raw.company)
          : typeof raw.organization === 'string'
            ? raw.organization.trim()
            : undefined;

      return {
        id: member.id,
        ...(explicitId && idCounts.get(explicitId) === 1 ? { visualCmsId: explicitId } : {}),
        name: typeof raw.name === 'string' ? raw.name.trim() : '',
        designation: typeof raw.designation === 'string' ? raw.designation.trim() : '',
        image: photo,
        photoUrl: photo,
        biography: localizedDetails(member.biography),
        professionalBackground: localizedDetails(member.professionalBackground),
        education: localizedDetails(member.education),
        achievements: localizedDetails(member.achievements),
        ...(company ? { company } : {}),
      };
    });

  if (isArray) return published;
  return {
    teamName: typeof envelope?.teamName === 'string' ? envelope.teamName : '',
    tenure: typeof envelope?.tenure === 'string' ? envelope.tenure : '',
    officeBearers: published,
  };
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
