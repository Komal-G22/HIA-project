
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { signToken, SESSION_COOKIE, SESSION_DURATION } from '@/backend/auth';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';

function getSafeDatabaseTarget() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return { host: 'unavailable', database: 'unavailable' };
  }

  try {
    const url = new URL(connectionString);
    return {
      host: url.hostname,
      database: url.pathname.replace(/^\/+/, '') || 'unknown',
    };
  } catch {
    return { host: 'invalid', database: 'unknown' };
  }
}

function logPreviewLoginDiagnostic(userFound: boolean) {
  if (process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview') {
    return;
  }

  console.info('[LOGIN DIAGNOSTIC]', {
    ...getSafeDatabaseTarget(),
    userFound,
  });
}

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'login');
    if (limited) return limited;
    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid login details.' }, { status: 400 });
    }
    const email = normalizeEmail(body.email);

    const password =
      typeof body.password === 'string'
        ? body.password
        : '';

    if (!email || !password.trim()) {
      return NextResponse.json(
        { error: !email ? 'Please enter a valid email address.' : 'Password is required.' },
        { status: 400 }
      );
    }

    if (password.length > 128) {
      return NextResponse.json(
        { error: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        role: true,
        phone: true,
        profileImageUrl: true,
        emailVerified: true,
        passwordSetupComplete: true,
        companyId: true,
        company: {
          select: {
            id: true,
            name: true,
            membershipNo: true,
            status: true,
          },
        },
      },
    });
    logPreviewLoginDiagnostic(!!user);

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    if (!user.emailVerified) {
      return NextResponse.json(
        { error: 'Verify your email address before signing in.', code: 'EMAIL_NOT_VERIFIED' },
        { status: 403 }
      );
    }

    if (!user.passwordSetupComplete) {
      return NextResponse.json(
        { error: 'Complete your initial password setup before signing in.', code: 'PASSWORD_SETUP_REQUIRED' },
        { status: 403 }
      );
    }

    const isMatch = await bcrypt.compare(
      password,
      user.passwordHash
    );
    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    // Only recognized account roles are accepted.
    if (!['ADMIN', 'MEMBER', 'APPLICANT'].includes(user.role)) {
      return NextResponse.json(
        { error: 'This account is not authorized to log in.' },
        { status: 403 }
      );
    }

    // Members must have an active company membership.
    if (
      user.role === 'MEMBER' &&
      (!user.company || user.company.status !== 'ACTIVE')
    ) {
      return NextResponse.json(
        {
          error: 'Your membership is pending approval or inactive. Please contact the HIA Secretariat.',
        },
        { status: 403 }
      );
    }

    // Create a session containing only the database user ID.
    const token = signToken({ id: user.id });

    const sessionUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyId: user.companyId,
      companyName: user.company?.name ?? null,
      membershipNo: user.company?.membershipNo ?? null,
      phone: user.phone,
      profileImageUrl: user.profileImageUrl,
    };

    const response = NextResponse.json({
      success: true,
      user: sessionUser,
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_DURATION,
    });

    return response;
  } catch (error) {
    console.error('[LOGIN ERROR]', {
      name: error instanceof Error ? error.name : 'UnknownError',
    });

    return NextResponse.json(
      { error: 'Unable to process login. Please try again later.' },
      { status: 500 }
    );
  }
}
