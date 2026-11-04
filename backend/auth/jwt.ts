if (typeof window !== 'undefined') {
  throw new Error('Authentication modules cannot be imported into a browser environment.');
}

import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import prisma from '../db/client';
import { SessionUser } from '../../types/models';

const JWT_SECRET = process.env.JWT_SECRET || 'hia-secure-token-2026';

/**
 * Sign a JWT token for the authenticated user session (valid for 7 days)
 */
export function signToken(user: SessionUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

/**
 * Verify and decode an incoming JWT session token
 */
export function verifyToken(token: string): SessionUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionUser;
  } catch (err) {
    return null;
  }
}

/**
 * Resolve the current authenticated user from session cookies and verify against DB
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('hia_session')?.value;
    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload || !payload.id) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      include: {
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

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      companyId: user.companyId,
      companyName: user.company?.name ?? null,
      membershipNo: user.company?.membershipNo ?? null,
    };
  } catch (error) {
    console.error('Error fetching current user:', error);
    return null;
  }
}
