import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/backend/db';
import {
  SESSION_COOKIE,
  SESSION_DURATION,
  signToken,
} from '@/backend/auth';
import { authRateLimit } from '@/backend/services/authRateLimit';
import {
  GOOGLE_NONCE_COOKIE,
  GOOGLE_NONCE_COOKIE_PATH,
  GoogleIdentityError,
  verifyGoogleIdentityToken,
  type GoogleIdentity,
} from '@/backend/services/googleAuth';
import { isRecord } from '@/lib/shared/validation';

type ExistingHiaAccount = {
  id: string;
  email: string;
  role: string;
  googleSubject: string | null;
  emailVerified: boolean;
  passwordSetupComplete: boolean;
  companyId: string | null;
  companyStatus: string | null;
};

function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function clearNonce(response: NextResponse) {
  response.cookies.set(GOOGLE_NONCE_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: GOOGLE_NONCE_COOKIE_PATH,
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}

function errorResponse(message: string, status: number) {
  return clearNonce(NextResponse.json({ error: message }, { status }));
}

export async function POST(request: Request) {
  const limited = await authRateLimit(request, 'google-login');
  if (limited) return limited;
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const nonce = (await cookies()).get(GOOGLE_NONCE_COOKIE)?.value;
  const body: unknown = await request.json().catch(() => null);
  if (!nonce || !isRecord(body) || typeof body.credential !== 'string') {
    return errorResponse('Google sign-in could not be verified. Please try again.', 400);
  }

  let identity: GoogleIdentity;
  try {
    identity = await verifyGoogleIdentityToken(body.credential, nonce);
  } catch (error) {
    if (error instanceof GoogleIdentityError) {
      if (error.code === 'not_configured') {
        return errorResponse('Google Sign-In is not configured.', 503);
      }
      if (error.code === 'unverified_email') {
        return errorResponse('Verify your Google email address before signing in.', 403);
      }
      if (error.code === 'invalid_nonce') {
        return errorResponse('Google sign-in expired. Please try again.', 403);
      }
      return errorResponse('Google identity could not be verified.', 401);
    }
    console.error('[GOOGLE AUTH] Token verification failed:', error instanceof Error ? error.name : 'UnknownError');
    return errorResponse('Unable to verify Google sign-in. Please try again.', 503);
  }

  try {
    const matches = await prisma.$queryRaw<ExistingHiaAccount[]>`
      SELECT
        u.id,
        u.email,
        u.role,
        u."googleSubject",
        u."emailVerified",
        u."passwordSetupComplete",
        u."companyId",
        c.status AS "companyStatus"
      FROM "User" AS u
      LEFT JOIN "Company" AS c ON c.id = u."companyId"
      WHERE LOWER(u.email) = LOWER(${identity.email})
      LIMIT 2
    `;

    if (matches.length === 0) {
      return errorResponse('This Google account is not registered with HIA.', 404);
    }
    if (matches.length !== 1) {
      return errorResponse('HIA account matching is ambiguous. Contact the Secretariat.', 409);
    }

    const user = matches[0];
    const company = user.companyId
      ? { status: user.companyStatus }
      : null;
    if (!user.emailVerified || !user.passwordSetupComplete) {
      return errorResponse(
        'Complete HIA email verification and account setup before using Google sign-in.',
        403
      );
    }
    if (!['ADMIN', 'MEMBER', 'APPLICANT'].includes(user.role)) {
      return errorResponse('This HIA account is not eligible to sign in.', 403);
    }
    if (user.role === 'MEMBER' && company?.status !== 'ACTIVE') {
      return errorResponse(
        'Your HIA membership is pending approval or inactive. Please contact the Secretariat.',
        403
      );
    }
    if (user.role === 'APPLICANT') {
      const applications = await prisma.$queryRaw<Array<{ status: string }>>`
        SELECT status
        FROM "MembershipApplication"
        WHERE LOWER(email) = LOWER(${user.email})
        LIMIT 2
      `;
      if (applications.length > 1) {
        return errorResponse('HIA application matching is ambiguous. Contact the Secretariat.', 409);
      }
      if (applications.some((application) => application.status === 'REJECTED')) {
        return errorResponse('This HIA application is not eligible for portal access.', 403);
      }
    }

    const linkedUsers = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "User"
      WHERE "googleSubject" = ${identity.subject}
      LIMIT 1
    `;
    const linkedUser = linkedUsers[0] ?? null;
    if (linkedUser && linkedUser.id !== user.id) {
      return errorResponse('This Google account is already linked to another HIA account.', 409);
    }
    if (user.googleSubject && user.googleSubject !== identity.subject) {
      return errorResponse('This HIA account is already linked to a different Google account.', 409);
    }
    if (!user.googleSubject) {
      const linked = await prisma.$executeRaw`
        UPDATE "User"
        SET "googleSubject" = ${identity.subject}
        WHERE id = ${user.id} AND "googleSubject" IS NULL
      `;
      if (linked !== 1) {
        const latestRecords = await prisma.$queryRaw<Array<{ googleSubject: string | null }>>`
          SELECT "googleSubject"
          FROM "User"
          WHERE id = ${user.id}
          LIMIT 1
        `;
        const latest = latestRecords[0];
        if (latest?.googleSubject !== identity.subject) {
          return errorResponse('The HIA account link changed. Please try again.', 409);
        }
      }
    }

    const response = clearNonce(
      NextResponse.json({ success: true, role: user.role })
    );
    response.cookies.set(SESSION_COOKIE, signToken({ id: user.id }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_DURATION,
    });
    return response;
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error.code === 'P2002' ||
        (error.code === 'P2010' &&
          'meta' in error &&
          typeof error.meta === 'object' &&
          error.meta !== null &&
          'code' in error.meta &&
          error.meta.code === '23505'))
    ) {
      return errorResponse('This Google account is already linked to another HIA account.', 409);
    }
    console.error('[GOOGLE AUTH] Account linking failed:', error instanceof Error ? error.name : 'UnknownError');
    return errorResponse('Unable to complete HIA sign-in. Please try again.', 503);
  }
}
