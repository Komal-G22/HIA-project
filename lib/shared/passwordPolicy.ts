export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_POLICY_SUMMARY =
  'At least 10 characters, including uppercase, lowercase, a number, and a special character.';

export function getPasswordRequirements(password: string) {
  return [
    { key: 'length', label: `At least ${PASSWORD_MIN_LENGTH} characters`, met: password.length >= PASSWORD_MIN_LENGTH },
    { key: 'uppercase', label: 'An uppercase letter', met: /[A-Z]/.test(password) },
    { key: 'lowercase', label: 'A lowercase letter', met: /[a-z]/.test(password) },
    { key: 'number', label: 'A number', met: /\d/.test(password) },
    { key: 'special', label: 'A special character', met: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function isStrongPassword(password: string): boolean {
  return password.length <= PASSWORD_MAX_LENGTH && getPasswordRequirements(password).every((rule) => rule.met);
}

export function getPasswordPolicyError(password: string): string | null {
  const missing = getPasswordRequirements(password).filter((rule) => !rule.met).map((rule) => rule.label.toLowerCase());
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be no longer than ${PASSWORD_MAX_LENGTH} characters.`;
  }
  return missing.length ? `Password must include ${missing.join(', ')}.` : null;
}
