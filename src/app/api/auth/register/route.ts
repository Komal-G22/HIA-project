import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { sendVerificationEmail } from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { isRecord, normalizeEmail, normalizeIndianMobile, normalizeRequiredText } from '@/lib/shared/validation';

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'register');
    if (limited) return limited;
    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid registration details.' }, { status: 400 });
    }
    const name = normalizeRequiredText(body.name, 2, 120);
    const email = normalizeEmail(body.email);
    const phone = normalizeIndianMobile(body.phone);

    if (!name) {
      return NextResponse.json({ error: 'Enter a valid full name.' }, { status: 400 });
    }
    if (!email) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'An account already exists for this email. Sign in or request a password reset.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
    let user;
    try {
      user = await prisma.user.create({
        data: {
          email,
          name,
          phone,
          passwordHash,
          role: 'APPLICANT',
          emailVerified: false,
          passwordSetupComplete: false,
        },
        select: { id: true, email: true, name: true },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        return NextResponse.json(
          { error: 'An account already exists for this email. Sign in or request a password reset.' },
          { status: 409 }
        );
      }
      throw error;
    }

    try {
      await sendVerificationEmail(user);
    } catch (error) {
      console.error('[AUTH REGISTER] Verification email delivery failed:', error);
      return NextResponse.json(
        {
          success: false,
          accountCreated: true,
          error: 'Your account is pending verification, but the email could not be sent. Please use Resend verification.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Account created. Check your email for the verification link.',
    });
  } catch (error) {
    console.error('[AUTH REGISTER] Registration failed:', error);
    return NextResponse.json({ error: 'Unable to create your account.' }, { status: 500 });
  }
}
