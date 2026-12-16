
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma, { isMissingColumnError } from '@/backend/db';
import { signToken, SESSION_COOKIE, SESSION_DURATION } from '@/backend/auth';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';
import { normalizeMemberCode } from '@/lib/shared/memberCode';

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

function getLoginFailureDiagnostics(error: unknown) {
  const name = error instanceof Error ? error.name : 'UnknownError';
  const details = error && typeof error === 'object' ? error as { code?: unknown; errorCode?: unknown; message?: unknown } : {};
  const prismaCode = typeof details.code === 'string' && /^[A-Z]\d{4}$/.test(details.code)
    ? details.code
    : typeof details.errorCode === 'string' && /^[A-Z]\d{4}$/.test(details.errorCode)
      ? details.errorCode
      : undefined;
  const message = typeof details.message === 'string' ? details.message.toLowerCase() : '';
  let category = 'UNEXPECTED_LOGIN_FAILURE';
  if (/can't reach database server|connection refused|connect timed out|econnrefused/.test(message)) {
    category = 'DATABASE_UNREACHABLE';
  } else if (/authentication failed.*database|password authentication failed/.test(message)) {
    category = 'DATABASE_AUTHENTICATION_FAILED';
  } else if (/jwt_secret must be configured/.test(message)) {
    category = 'JWT_SECRET_CONFIGURATION';
  } else if (/invalid.*(salt|hash)|illegal arguments: string, undefined/.test(message)) {
    category = 'PASSWORD_HASH_INVALID';
  } else if (prismaCode === 'P2021' || prismaCode === 'P2022') {
    category = 'DATABASE_SCHEMA_MISMATCH';
  }
  return { name, category, ...(prismaCode ? { prismaCode } : {}) };
}

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'login');
    if (limited) return limited;
    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid login details.' }, { status: 400 });
    }
    // The login field accepts either a registered email or an HIA member code (e.g. HIA01).
    const identifier =
      typeof body.username === 'string' ? body.username : typeof body.email === 'string' ? body.email : '';
    const memberCode = identifier.includes('@') ? null : normalizeMemberCode(identifier);
    const email = memberCode ? null : normalizeEmail(identifier);
    const where = memberCode ? { memberCode } : { email: email ?? '' };

    const password =
      typeof body.password === 'string'
        ? body.password
        : '';

    if ((!email && !memberCode) || !password.trim()) {
      return NextResponse.json(
        {
          error:
            !email && !memberCode
              ? 'Enter your registered email or your HIA member code (e.g. HIA01).'
              : 'Password is required.',
        },
        { status: 400 }
      );
    }

    if (password.length > 128) {
      return NextResponse.json(
        { error: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    let user: {
      id: string;
      email: string;
      name: string;
      passwordHash: string;
      role: string;
      phone: string | null;
      profileImageUrl: string | null;
      emailVerified: boolean;
      passwordSetupComplete: boolean;
      memberCode: string | null;
      mustChangePassword: boolean;
      companyId: string | null;
      company: {
        id: string;
        name: string;
        membershipNo: string | null;
        status: string;
      } | null;
    } | null = null;

    try {
      user = await prisma.user.findUnique({
        where,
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
          memberCode: true,
          mustChangePassword: true,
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
    } catch (lookupError: unknown) {
      if (!isMissingColumnError(lookupError)) {
        throw lookupError;
      }
      console.warn(
        '[LOGIN] Pending User columns missing in database (P2022); using base User schema fallback until migrations are applied.'
      );
      if (memberCode) throw lookupError;
      const baseUser = await prisma.user.findUnique({
        where: { email: email ?? '' },
        select: {
          id: true,
          email: true,
          name: true,
          passwordHash: true,
          role: true,
          phone: true,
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
      if (baseUser) {
        user = {
          ...baseUser,
          profileImageUrl: null,
          emailVerified: true,
          passwordSetupComplete: true,
          memberCode: null,
          mustChangePassword: false,
        };
      }
    }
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
      memberCode: user.memberCode ?? memberCode,
      mustChangePassword: user.mustChangePassword,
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
    // Never log submitted credentials, password hashes, session tokens, or raw database errors.
    console.error('[LOGIN ERROR]', getLoginFailureDiagnostics(error));

    return NextResponse.json(
      { error: 'Unable to process login. Please try again later.' },
      { status: 500 }
    );
  }
}
