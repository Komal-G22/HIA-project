export type CmsVisualPathSegment = string | { recordId: string };
export type CmsVisualPath = CmsVisualPathSegment[];

const CONTACT_FIELDS = new Set([
  'address',
  'phone',
  'email',
  'workingHours',
  'heading',
  'description',
  'categoryHeading',
  'categoryDescription',
  'addressHeading',
  'addressLabel',
  'telephoneLabel',
  'emailLabel',
  'workingHoursLabel',
  'directionsPrompt',
  'directionsLabel',
  'directionsUrl',
  'mapEmbedUrl',
]);

const ABOUT_FIELDS = new Set([
  'heading',
  'heroBadge',
  'description',
  'introduction',
  'history.badge',
  'history.heading',
  'vision.heading',
  'vision.text',
  'vision.caption',
  'mission.heading',
  'mission.caption',
  'objectives.badge',
  'objectives.heading',
  'achievements.badge',
  'achievements.heading',
  'leadership.badge',
  'leadership.heading',
  'leadership.description',
  'leadership.officeBearersHeading',
  'leadership.officeBearersDescription',
  'leadership.committeeHeading',
  'leadership.committeeDescription',
  'leadership.charterHeading',
  'leadership.charterDescription',
]);

const OFFICE_BEARER_FIELDS = new Set([
  'name',
  'designation',
  'biography.en',
  'biography.kn',
  'professionalBackground.en',
  'professionalBackground.kn',
  'education.en',
  'education.kn',
  'achievements.en',
  'achievements.kn',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validPath(path: unknown): path is CmsVisualPath {
  return Array.isArray(path) &&
    path.length > 0 &&
    path.length <= 8 &&
    path.every((part) =>
      typeof part === 'string'
        ? /^[A-Za-z][A-Za-z0-9_]{0,80}$/.test(part) && !['__proto__', 'prototype', 'constructor'].includes(part)
        : isRecord(part) &&
          typeof part.recordId === 'string' &&
          /^[A-Za-z0-9_-]{1,100}$/.test(part.recordId)
    );
}

export function isAllowedCmsVisualPath(key: string, value: unknown): value is CmsVisualPath {
  if (!validPath(value)) return false;
  const path = value as CmsVisualPath;
  const stringParts = path.filter((part): part is string => typeof part === 'string');
  const fields = stringParts[0] === 'en' || stringParts[0] === 'kn'
    ? stringParts.slice(1)
    : stringParts;

  if (key === 'contact_details') {
    return path.every((part) => typeof part === 'string') &&
      fields.length === 1 &&
      CONTACT_FIELDS.has(fields[0]);
  }

  if (key === 'about_cms') {
    return path.every((part) => typeof part === 'string') &&
      ABOUT_FIELDS.has(fields.join('.'));
  }

  if (key === 'office_bearers_2026_2028') {
    const recordParts = path.filter((part) => typeof part !== 'string');
    if (recordParts.length !== 1) return false;
    const recordIndex = path.findIndex((part) => typeof part !== 'string');
    const prefix = path.slice(0, recordIndex);
    if (
      prefix.length > 1 ||
      (prefix.length === 1 && prefix[0] !== 'officeBearers')
    ) return false;
    const field = path
      .slice(recordIndex + 1)
      .filter((part): part is string => typeof part === 'string')
      .join('.');
    return OFFICE_BEARER_FIELDS.has(field) &&
      path.slice(recordIndex + 1).every((part) => typeof part === 'string');
  }

  return false;
}

export function setCmsVisualValue(
  currentValue: unknown,
  path: CmsVisualPath,
  nextValue: string
): unknown {
  const updated = JSON.parse(JSON.stringify(currentValue)) as unknown;
  let cursor: unknown = updated;

  for (let index = 0; index < path.length; index += 1) {
    const part = path[index];
    if (typeof part !== 'string') {
      const records = Array.isArray(cursor)
        ? cursor
        : isRecord(cursor) && Array.isArray(cursor.officeBearers)
          ? cursor.officeBearers
          : null;
      const record = records?.find(
        (candidate) => isRecord(candidate) && candidate.id === part.recordId
      );
      if (!record) throw new Error('The selected CMS record no longer exists.');
      cursor = record;
      continue;
    }

    if (!isRecord(cursor)) {
      throw new Error('The selected CMS field path is invalid.');
    }
    if (index === path.length - 1) {
      cursor[part] = nextValue;
      continue;
    }
    if (cursor[part] === undefined || cursor[part] === null) {
      cursor[part] = {};
    }
    cursor = cursor[part];
  }

  return updated;
}
