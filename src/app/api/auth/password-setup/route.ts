import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { consumeAuthToken, findAuthToken } from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';

function isStrongPassword(password: string): boolean {
  return password.length >= 12 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password);
}

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'password-setup');
    if (limited) return limited;
    const body = await req.json();
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isStrongPassword(password) || password.length > 128) {
      return NextResponse.json(
        { error: 'Use at least 12 characters with uppercase, lowercase, and a number.' },
        { status: 400 }
      );
    }

    const record = await findAuthToken(token, 'PASSWORD_SETUP');
    if (!record || !record.user.emailVerified || record.user.passwordSetupComplete) {
      return NextResponse.json(
        { error: 'This password setup link is invalid, expired, or already used.' },
        { status: 400 }
      );
    }
    if (!(await consumeAuthToken(record.id))) {
      return NextResponse.json(
        { error: 'This password setup link is invalid, expired, or already used.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash, passwordSetupComplete: true },
      }),
      prisma.authToken.updateMany({
        where: {
          userId: record.userId,
          purpose: 'PASSWORD_SETUP',
          usedAt: null,
        },
        data: { usedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ success: true, message: 'Password created. You can now sign in.' });
  } catch (error) {
    console.error('[AUTH PASSWORD SETUP] Failed:', error);
    return NextResponse.json({ error: 'Unable to create the password.' }, { status: 500 });
  }
}
