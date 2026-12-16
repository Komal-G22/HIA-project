import 'server-only';

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const KEY_ENV = 'PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY';
const VERSION = 'v1';

export type PasswordResetDeliveryPayload = {
  provider: 'gmail' | 'resend';
  token: string;
  resetUrl: string;
  email: string;
  name: string;
  expiresAt: string;
  from: string;
  subject: string;
  html: string;
  text: string;
};

function encryptionKey(): Buffer {
  const value = process.env[KEY_ENV];
  if (!value || !/^[a-fA-F0-9]{64}$/.test(value)) {
    throw new Error(`${KEY_ENV} must be configured as exactly 64 hexadecimal characters.`);
  }
  return Buffer.from(value, 'hex');
}

export function encryptPasswordResetPayload(payload: PasswordResetDeliveryPayload): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(Buffer.from(VERSION, 'utf8'));
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  return [VERSION, iv.toString('hex'), cipher.getAuthTag().toString('hex'), encrypted.toString('hex')].join('.');
}

export function decryptPasswordResetPayload(value: string): PasswordResetDeliveryPayload {
  const [version, ivHex, tagHex, ciphertextHex, ...extra] = value.split('.');
  if (
    version !== VERSION || extra.length ||
    !/^[a-fA-F0-9]{24}$/.test(ivHex || '') ||
    !/^[a-fA-F0-9]{32}$/.test(tagHex || '') ||
    !ciphertextHex || !/^(?:[a-fA-F0-9]{2})+$/.test(ciphertextHex)
  ) {
    throw new Error('Invalid encrypted password reset payload.');
  }

  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAAD(Buffer.from(VERSION, 'utf8'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
  const payload: unknown = JSON.parse(plaintext);
  if (
    !payload || typeof payload !== 'object' ||
    !['gmail', 'resend'].includes((payload as PasswordResetDeliveryPayload).provider) ||
    typeof (payload as PasswordResetDeliveryPayload).token !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).resetUrl !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).email !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).name !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).expiresAt !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).from !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).subject !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).html !== 'string' ||
    typeof (payload as PasswordResetDeliveryPayload).text !== 'string'
  ) {
    throw new Error('Invalid password reset delivery payload.');
  }
  return payload as PasswordResetDeliveryPayload;
}
