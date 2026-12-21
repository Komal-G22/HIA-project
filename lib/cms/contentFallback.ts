/**
 * Merge public CMS data over the site's established content defaults.
 * Missing fields and empty arrays fall back to established defaults, while
 * explicitly saved strings (including empty strings) remain authoritative.
 * This is display-only and must never persist defaults back to the CMS.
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
    return (typeof saved === 'string' ? saved.trim() : defaults) as T;
  }
  return (saved === undefined || saved === null ? defaults : saved) as T;
}
