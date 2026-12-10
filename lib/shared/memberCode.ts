/** Placeholder email domain used for imported members whose real email is not known yet. */
export const PLACEHOLDER_EMAIL_DOMAIN = 'members.hia.invalid';

export function isPlaceholderEmail(email: string | null | undefined): boolean {
  return !email || email.toLowerCase().endsWith(`@${PLACEHOLDER_EMAIL_DOMAIN}`);
}

/**
 * Normalizes a typed member code to the stored form: " hia 7 " -> "HIA07",
 * "HIA142" -> "HIA142". Returns null when the value is not a member code.
 */
export function normalizeMemberCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = value.replace(/[\s-]+/g, '').toUpperCase().match(/^HIA0*(\d{1,4})$/);
  if (!match) return null;
  return `HIA${match[1].padStart(2, '0')}`;
}
