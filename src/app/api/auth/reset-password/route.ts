import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { findAuthToken } from '@/backend/services/authEmailService';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { getPasswordPolicyError } from '@/lib/shared/passwordPolicy';

class InvalidPasswordResetAttempt extends Error {}

const invalidTokenResponse = () => NextResponse.json(
  {
    code: 'INVALID_RESET_TOKEN',
    error: 'This password reset link is invalid, expired, or already used.',
  },
  { status: 400 }
);

export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'reset-password');
    if (limited) return limited;
    const body = await req.json();
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const passwordError = getPasswordPolicyError(password);
    if (passwordError) {
      return NextResponse.json(
        { error: passwordError || 'Please choose a stronger password.' },
        { status: 400 }
      );
    }

    const record = await findAuthToken(token, 'PASSWORD_RESET');
    if (!record || !record.user.emailVerified || !record.user.passwordSetupComplete) {
      return invalidTokenResponse();
    }

    // Hashing can fail or be expensive; do it before any token state changes.
    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();
    let updated = false;
    try {
      updated = await prisma.$transaction(async (tx) => {
        const userUpdate = await tx.user.updateMany({
          where: { id: record.userId, emailVerified: true, passwordSetupComplete: true },
          data: { passwordHash },
        });
        if (userUpdate.count !== 1) throw new InvalidPasswordResetAttempt();

        const tokenUpdate = await tx.authToken.updateMany({
          where: {
            id: record.id,
            userId: record.userId,
            purpose: 'PASSWORD_RESET',
            usedAt: null,
            expiresAt: { gt: now },
          },
          data: { usedAt: now },
        });
        if (tokenUpdate.count !== 1) throw new InvalidPasswordResetAttempt();

        const otherTokens = await tx.authToken.findMany({
          where: {
            userId: record.userId,
            purpose: 'PASSWORD_RESET',
            id: { not: record.id },
            usedAt: null,
          },
          select: { id: true },
        });
        const otherTokenIds = otherTokens.map((item) => item.id);
        await tx.authToken.updateMany({
          where: { id: { in: otherTokenIds }, usedAt: null },
          data: { usedAt: now },
        });
        if (otherTokenIds.length) {
          await tx.passwordResetOutbox.updateMany({
            where: {
              tokenId: { in: otherTokenIds },
              status: { in: ['PENDING', 'PROCESSING', 'UNCERTAIN', 'ACTIVE'] },
            },
            data: {
              status: 'SUPERSEDED',
              encryptedPayload: null,
              leaseExpiresAt: null,
              leaseToken: null,
              lastErrorCode: 'TOKEN_INVALIDATED_BY_PASSWORD_RESET',
            },
          });
        }
        return true;
      });
    } catch (error) {
      if (error instanceof InvalidPasswordResetAttempt) return invalidTokenResponse();
      throw error;
    }

    if (!updated) return invalidTokenResponse();
    return NextResponse.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    console.error('[AUTH RESET PASSWORD] Failed:', error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Unable to reset the password.' }, { status: 500 });
  }
}
