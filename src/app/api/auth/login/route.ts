
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { signToken, SESSION_COOKIE, SESSION_DURATION } from '@/backend/auth';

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
    const body = await req.json();

    const email =
      typeof body.email === 'string'
        ? body.email.toLowerCase().trim()
        : '';

    const password =
      typeof body.password === 'string'
        ? body.password
        : '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    if (email.length > 254 || password.length > 128) {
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
