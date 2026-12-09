const EMAIL_PATTERN =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
const INDIAN_MOBILE_PATTERN =
  /^(?:\+91\s*)?([6-9]\d{9}|[6-9]\d{4}\s+\d{5})$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim();
  if (email.length > 254) return null;

  const atIndex = email.lastIndexOf('@');
  if (atIndex < 1 || atIndex > 64) return null;
  const domain = email.slice(atIndex + 1);
  if (!EMAIL_PATTERN.test(email) || domain.length > 253) return null;
  return email.toLowerCase();
}

export function isValidEmail(value: unknown): value is string {
  return normalizeEmail(value) !== null;
}

export function normalizeIndianMobile(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(INDIAN_MOBILE_PATTERN);
  if (!match) return null;

  const digits = match[1].replace(/\s/g, '');
  if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

export function normalizeIndianContactPhone(value: unknown): string | null {
  const mobile = normalizeIndianMobile(value);
  if (mobile) return mobile;
  if (typeof value !== 'string') return null;

  const match = value.trim().match(
    /^(?:\+91\s*)?(0?\d{2,4})[\s-]+(\d{3,4})[\s-]+(\d{4})$/
  );
  if (!match) return null;

  let digits = `${match[1]}${match[2]}${match[3]}`;
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length !== 10 || !/^\d{10}$/.test(digits)) return null;
  return `+91${digits}`;
}

export function normalizeRequiredText(
  value: unknown,
  minLength = 2,
  maxLength = 200
): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (text.length < minLength || text.length > maxLength) return null;
  return text;
}

export function normalizeGSTIN(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const gstin = value.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)
    ? gstin
    : null;
}
