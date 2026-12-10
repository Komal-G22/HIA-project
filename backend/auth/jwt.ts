
import 'server-only';

import jwt, { JwtPayload } from 'jsonwebtoken';
import { cookies } from 'next/headers';
import prisma, { isMissingColumnError } from '../db/client';
import { SessionUser } from '../../types/models';

const SESSION_COOKIE = 'hia_session';
const SESSION_DURATION = 60 * 60 * 24; // 1 day

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET must be configured with at least 32 characters.'
    );
  }

  return secret;
}

/**
 * Create a JWT containing only the user's ID.
 * Other user information is always retrieved from the database.
 */
export function signToken(user: Pick<SessionUser, 'id'>): string {
  return jwt.sign(
    { sub: user.id },
    getJwtSecret(),
    {
      expiresIn: SESSION_DURATION,
      algorithm: 'HS256',
    }
  );
}

/**
 * Verify a JWT session token.
 */
export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    }) as JwtPayload;

    if (typeof decoded.sub !== 'string' || !decoded.sub) {
      return null;
    }

    return { id: decoded.sub } as SessionUser;
  } catch {
    return null;
  }
}

/**
 * Retrieve the currently authenticated user from the session cookie.
 * User information and role are always checked against the database.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    if (!token) return null;

    const payload = verifyToken(token);

    if (!payload?.id) return null;

    let user: {
      id: string;
      email: string;
      name: string;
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
        where: { id: payload.id },
        select: {
          id: true,
          email: true,
          name: true,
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
      const baseUser = await prisma.user.findUnique({
        where: { id: payload.id },
        select: {
          id: true,
          email: true,
          name: true,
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

    if (!user) return null;

    if (!user.emailVerified || !user.passwordSetupComplete) return null;

    // Members must have an active company membership.
    if (
      user.role === 'MEMBER' &&
      (!user.company || user.company.status !== 'ACTIVE')
    ) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as SessionUser['role'],
      companyId: user.companyId,
      companyName: user.company?.name ?? null,
      membershipNo: user.company?.membershipNo ?? null,
      phone: user.phone,
      profileImageUrl: user.profileImageUrl,
      memberCode: user.memberCode,
      mustChangePassword: user.mustChangePassword,
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
}

export { SESSION_COOKIE, SESSION_DURATION };
