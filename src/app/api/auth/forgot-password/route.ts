import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { sendPasswordResetEmail } from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';

const genericResponse = {
  success: true,
  message: 'If an eligible account exists, password reset instructions will be processed shortly.',
};

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'forgot-password');
    if (limited) return limited;
    const body: unknown = await req.json().catch(() => null);
    const email = isRecord(body) ? normalizeEmail(body.email) : null;
    if (!email) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        emailVerified: true,
        passwordSetupComplete: true,
      },
    });

    if (user?.emailVerified && user.passwordSetupComplete) {
      try {
        await sendPasswordResetEmail(user);
      } catch (error) {
        console.error(
          '[AUTH FORGOT PASSWORD] Reset email delivery failed:',
          error instanceof Error ? error.name : 'UnknownError'
        );
        // Keep the response identical for known and unknown addresses.
      }
    }

    return NextResponse.json(genericResponse);
  } catch (error) {
    console.error('[AUTH FORGOT PASSWORD] Request failed:', error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json(genericResponse);
  }
}
