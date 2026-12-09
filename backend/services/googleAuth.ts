import 'server-only';

import { OAuth2Client } from 'google-auth-library';
import { normalizeEmail } from '@/lib/shared/validation';

export const GOOGLE_NONCE_COOKIE = 'hia_google_nonce';
export const GOOGLE_NONCE_COOKIE_PATH = '/api/auth/google';

export type GoogleIdentity = {
  subject: string;
  email: string;
};

export class GoogleIdentityError extends Error {
  constructor(
    public readonly code:
      | 'not_configured'
      | 'invalid_token'
      | 'invalid_issuer'
      | 'invalid_audience'
      | 'expired_token'
      | 'unverified_email'
      | 'invalid_nonce'
      | 'invalid_claims'
  ) {
    super(code);
    this.name = 'GoogleIdentityError';
  }
}

export async function verifyGoogleIdentityToken(
  idToken: string,
  expectedNonce: string
): Promise<GoogleIdentity> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new GoogleIdentityError('not_configured');

  let payload;
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({
      idToken,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new GoogleIdentityError('invalid_token');
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new GoogleIdentityError('invalid_claims');
  }
  if (
    payload.iss !== 'accounts.google.com' &&
    payload.iss !== 'https://accounts.google.com'
  ) {
    throw new GoogleIdentityError('invalid_issuer');
  }
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audiences.includes(clientId)) {
    throw new GoogleIdentityError('invalid_audience');
  }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) {
    throw new GoogleIdentityError('expired_token');
  }
  if (payload.email_verified !== true) {
    throw new GoogleIdentityError('unverified_email');
  }
  if (
    !expectedNonce ||
    typeof payload.nonce !== 'string' ||
    payload.nonce !== expectedNonce
  ) {
    throw new GoogleIdentityError('invalid_nonce');
  }

  const email = normalizeEmail(payload.email);
  if (!email || payload.sub.length > 255) {
    throw new GoogleIdentityError('invalid_claims');
  }

  return { subject: payload.sub, email };
}
