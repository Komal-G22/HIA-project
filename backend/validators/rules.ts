import { ParticipantInput } from '../../types/models';
import {
  isValidEmail,
  normalizeEmail,
  normalizeGSTIN,
  normalizeIndianContactPhone,
  normalizeIndianMobile,
  normalizeRequiredText,
} from '../../lib/shared/validation';

export {
  isRecord,
  isValidEmail,
  normalizeEmail,
  normalizeGSTIN,
  normalizeIndianContactPhone,
  normalizeIndianMobile,
  normalizeRequiredText,
} from '../../lib/shared/validation';

export function isValidPhone(phone: string): boolean {
  return normalizeIndianMobile(phone) !== null;
}

export function isValidGSTIN(gstin: string): boolean {
  return normalizeGSTIN(gstin) !== null;
}

export function isValidPAN(pan: string): boolean {
  if (!pan || typeof pan !== 'string') return false;
  const re = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return re.test(pan.trim().toUpperCase());
}

export function validateEventParticipants(
  participants: ParticipantInput[],
  maxAllowed: number = 2
): { valid: boolean; error?: string } {
  if (!Array.isArray(participants) || participants.length === 0) {
    return { valid: false, error: 'At least one participant must be specified.' };
  }

  if (participants.length > maxAllowed) {
    return {
      valid: false,
      error: `Maximum ${maxAllowed} participant${maxAllowed > 1 ? 's' : ''} allowed per member company for this event.`,
    };
  }

  for (let i = 0; i < participants.length; i++) {
    const p = participants[i];
    if (!normalizeRequiredText(p.fullName, 2, 120)) {
      return { valid: false, error: `Participant ${i + 1}: Name is required.` };
    }
    const email = normalizeEmail(p.email);
    if (!email) {
      return { valid: false, error: `Participant ${i + 1}: Valid email address is required.` };
    }
    if (!normalizeIndianMobile(p.phone)) {
      return { valid: false, error: `Participant ${i + 1}: Valid phone number is required.` };
    }
  }

  return { valid: true };
}
