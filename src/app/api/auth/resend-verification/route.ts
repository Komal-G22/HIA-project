import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import {
  sendPasswordSetupEmail,
  sendVerificationEmail,
} from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';

const genericResponse = {
  success: true,
  message: 'If the account needs verification, an email will be sent shortly.',
};

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'resend-verification');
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
    if (user && (!user.emailVerified || !user.passwordSetupComplete)) {
      try {
        if (!user.emailVerified) await sendVerificationEmail(user);
        else await sendPasswordSetupEmail(user);
      } catch (error) {
        console.error('[AUTH RESEND] Verification email delivery failed:', error);
      }
    }
    return NextResponse.json(genericResponse);
  } catch (error) {
    console.error('[AUTH RESEND] Request failed:', error);
    return NextResponse.json({ error: 'Unable to process the request.' }, { status: 500 });
  }
}
