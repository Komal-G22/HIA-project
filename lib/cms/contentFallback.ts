/**
 * Merge public CMS data over the site's established content defaults.
 * Empty CMS strings/arrays and missing fields fall back to the previous public
 * content; non-empty CMS values override defaults. This is display-only and
 * must never be used to persist defaults back to the CMS.
 */
export function contentWithFallback<T>(defaults: T, saved: unknown): T {
  if (Array.isArray(defaults)) {
    if (!Array.isArray(saved) || saved.length === 0) return defaults;
    return saved.map((item, index) =>
      index < defaults.length ? contentWithFallback(defaults[index], item) : item
    ) as T;
  }

  if (defaults && typeof defaults === 'object') {
    const savedObject = saved && typeof saved === 'object' && !Array.isArray(saved)
      ? saved as Record<string, unknown>
      : {};
    const defaultObject = defaults as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries({ ...defaultObject, ...savedObject }).map(([key, value]) => [
        key,
        key in defaultObject
          ? contentWithFallback(defaultObject[key], key in savedObject ? value : undefined)
          : value,
      ])
    ) as T;
  }

  if (typeof defaults === 'string') {
    return (typeof saved === 'string' && saved.trim() ? saved : defaults) as T;
  }
  return (saved === undefined || saved === null ? defaults : saved) as T;
}
