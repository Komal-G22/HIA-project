const protectedPatterns = [
  /\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]\b/i,
  /\b[A-Z0-9]{8}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{12}\b/i,
  /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/,
  /\b[\w.!#$%&'*+/=?^`{|}~-]+@[\w.-]+\.[A-Za-z]{2,}\b/,
  /\bhttps?:\/\/\S+/i,
  /\b(?:password|token|secret|gstin|application id|member id)\s*[:=]\s*\S+/i,
  /^(?:\+?91[\s-]?)?[6-9]\d(?:[\s-]?\d){8}$/,
  /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9][A-Za-z0-9._/-]{3,}$/,
];

export function shouldSkipTranslation(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/^[\d\s₹$€£.,/%+\-():]+$/.test(trimmed)) return true;
  if (/^[A-Z][A-Z0-9._/-]{1,}$/.test(trimmed)) return true;
  return protectedPatterns.some((pattern) => pattern.test(trimmed));
}
