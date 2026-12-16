import { NextResponse } from 'next/server';
import { findAuthToken } from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'reset-password-validate');
    if (limited) return limited;

    const body: unknown = await req.json().catch(() => null);
    const token = body && typeof body === 'object' && 'token' in body && typeof body.token === 'string'
      ? body.token
      : '';
    const record = await findAuthToken(token, 'PASSWORD_RESET');
    return NextResponse.json({
      valid: Boolean(record?.user.emailVerified && record.user.passwordSetupComplete),
    });
  } catch (error) {
    console.error('[AUTH RESET PASSWORD] Token validation failed:', error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json(
      { valid: false, error: 'Unable to verify this reset link right now.' },
      { status: 503 }
    );
  }
}
