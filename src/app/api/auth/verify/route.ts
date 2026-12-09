import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import {
  consumeAuthToken,
  createAuthToken,
  findAuthToken,
} from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'verify');
    if (limited) return limited;
    const body = await req.json();
    const token = typeof body.token === 'string' ? body.token : '';
    const record = await findAuthToken(token, 'EMAIL_VERIFICATION');

    if (!record || record.user.emailVerified) {
      return NextResponse.json(
        { error: 'This verification link is invalid, expired, or already used.' },
        { status: 400 }
      );
    }

    if (!(await consumeAuthToken(record.id))) {
      return NextResponse.json(
        { error: 'This verification link is invalid, expired, or already used.' },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true, passwordSetupComplete: false },
    });

    const setup = await createAuthToken(record.userId, 'PASSWORD_SETUP');
    return NextResponse.json({
      success: true,
      setupToken: setup.token,
      message: 'Email verified. Create your password to finish activating the account.',
    });
  } catch (error) {
    console.error('[AUTH VERIFY] Verification failed:', error);
    return NextResponse.json({ error: 'Unable to verify this email.' }, { status: 500 });
  }
}
