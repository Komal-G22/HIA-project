if (typeof window !== 'undefined') {
  throw new Error('Authorization middleware cannot be imported into a browser environment.');
}

import { getCurrentUser } from '../auth/jwt';
import { SessionUser } from '../../types/models';

export class AuthorizationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number = 403) {
    super(message);
    this.name = 'AuthorizationError';
    this.statusCode = statusCode;
  }
}

/**
 * Asserts the current request is made by a verified Administrator
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthorizationError('Authentication required. Please log in.', 401);
  }
  if (user.role !== 'ADMIN') {
    throw new AuthorizationError('Access denied. Administrator privileges required.', 403);
  }
  return user;
}

/**
 * Asserts the current request is made by an active Association Member or Admin
 */
export async function requireMember(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthorizationError('Authentication required. Please log in.', 401);
  }
  if (user.role !== 'MEMBER' && user.role !== 'ADMIN') {
    throw new AuthorizationError('Access denied. Approved HIA Member privileges required.', 403);
  }
  return user;
}

/**
 * Asserts the current request is authenticated (any valid role)
 */
export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthorizationError('Authentication required. Please log in.', 401);
  }
  return user;
}
