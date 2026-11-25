import { ParticipantInput } from '../../types/models';

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^(\+91|91|0)?[6-9]\d{9}$/.test(cleaned);
}

export function isValidGSTIN(gstin: string): boolean {
  if (!gstin || typeof gstin !== 'string') return false;
  const re = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return re.test(gstin.trim().toUpperCase());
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
    if (!p.fullName || p.fullName.trim().length < 2) {
      return { valid: false, error: `Participant ${i + 1}: Name is required.` };
    }
    if (!p.email || !isValidEmail(p.email)) {
      return { valid: false, error: `Participant ${i + 1}: Valid email address is required.` };
    }
    if (!p.phone || p.phone.trim().length < 8) {
      return { valid: false, error: `Participant ${i + 1}: Valid phone number is required.` };
    }
  }

  return { valid: true };
}
