import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { isGmailConfigured } from '@/backend/services/mailer';
import { sendMemberCredentials } from '@/backend/services/memberLoginService';
import { isRecord } from '@/lib/shared/validation';
import { isPlaceholderEmail } from '@/lib/shared/memberCode';

export const dynamic = 'force-dynamic';

/** Lists every member login (users with an HIA member code). Admin only. */
export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const users = await prisma.user.findMany({
    where: { memberCode: { not: null } },
    select: {
      id: true,
      email: true,
      memberCode: true,
      mustChangePassword: true,
      tempPasswordSentAt: true,
      company: { select: { name: true } },
    },
  });
  const logins = users
    .map((user) => ({
      id: user.id,
      code: user.memberCode,
      companyName: user.company?.name ?? '',
      email: isPlaceholderEmail(user.email) ? '' : user.email,
      status: !user.tempPasswordSentAt
        ? 'NOT_SENT'
        : user.mustChangePassword
          ? 'SENT'
          : 'ACTIVE',
      tempPasswordSentAt: user.tempPasswordSentAt,
    }))
    .sort((a, b) => Number(a.code?.slice(3)) - Number(b.code?.slice(3)));

  return NextResponse.json({ logins, emailConfigured: isGmailConfigured(), sender: process.env.GMAIL_USER || null });
}

/** Emails temporary passwords to the given member logins. Admin only. */
export async function POST(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body: unknown = await req.json().catch(() => null);
  const ids =
    isRecord(body) && Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === 'string') : [];
  if (ids.length === 0 || ids.length > 500) {
    return NextResponse.json({ error: 'Select at least one member.' }, { status: 400 });
  }
  try {
    const results = await sendMemberCredentials(ids, admin.email);
    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not send emails.' },
      { status: 400 }
    );
  }
}
