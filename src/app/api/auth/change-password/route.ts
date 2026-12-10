import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { isRecord } from '@/lib/shared/validation';

function isStrongPassword(password: string): boolean {
  return password.length >= 12 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}

/** Lets a signed-in user replace their password (required after a temporary password). */
export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'change-password');
    if (limited) return limited;

    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
    }

    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide your passwords.' }, { status: 400 });
    }
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword) {
      return NextResponse.json({ error: 'Enter your current (temporary) password.' }, { status: 400 });
    }
    if (!isStrongPassword(newPassword) || newPassword.length > 128) {
      return NextResponse.json(
        { error: 'Use at least 12 characters with uppercase, lowercase, and a number.' },
        { status: 400 }
      );
    }
    if (newPassword === currentPassword) {
      return NextResponse.json(
        { error: 'Your new password must be different from the temporary one.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { id: true, passwordHash: true, email: true },
    });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: 'Your current password is incorrect.' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, mustChangePassword: false },
      }),
      prisma.auditLog.create({
        data: {
          action: 'PASSWORD_CHANGED',
          performedBy: sessionUser.memberCode || user.email,
          details: 'User changed their password.',
        },
      }),
    ]);

    return NextResponse.json({ success: true, role: sessionUser.role });
  } catch (error) {
    console.error('[AUTH CHANGE PASSWORD] Failed:', error instanceof Error ? error.name : error);
    return NextResponse.json({ error: 'Unable to change the password.' }, { status: 500 });
  }
}
