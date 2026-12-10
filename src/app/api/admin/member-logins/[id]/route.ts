import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';
import { PLACEHOLDER_EMAIL_DOMAIN } from '@/lib/shared/memberCode';

/** Sets (or clears) the email address a member's login details are sent to. Admin only. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const { id } = await params;
  const body: unknown = await req.json().catch(() => null);
  const raw = isRecord(body) && typeof body.email === 'string' ? body.email.trim() : '';

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, memberCode: true } });
  if (!user?.memberCode) {
    return NextResponse.json({ error: 'Member login not found.' }, { status: 404 });
  }

  let email: string;
  if (!raw) {
    email = `${user.memberCode.toLowerCase()}@${PLACEHOLDER_EMAIL_DOMAIN}`;
  } else {
    const normalized = normalizeEmail(raw);
    if (!normalized) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    email = normalized;
  }

  try {
    await prisma.user.update({ where: { id }, data: { email } });
    await prisma.company.updateMany({
      where: { users: { some: { id } }, contactEmail: '' },
      data: { contactEmail: raw ? email : '' },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'Another account already uses this email.' }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ success: true, email: raw ? email : '' });
}
