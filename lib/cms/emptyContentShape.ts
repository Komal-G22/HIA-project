/**
 * Keep a CMS record's structural fields available to renderers without
 * treating editorial defaults or demonstration copy as published content.
 * Arrays and strings start empty; layout and visibility metadata keep their
 * template values.
 */
export function emptyContentShape<T>(template: T): T {
  if (Array.isArray(template)) return [] as T;
  if (template && typeof template === 'object') {
    return Object.fromEntries(
      Object.entries(template).map(([key, value]) => [key, emptyContentShape(value)])
    ) as T;
  }
  return (typeof template === 'string' ? '' : template) as T;
}
