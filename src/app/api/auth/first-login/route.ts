import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { sendMemberCredentials } from '@/backend/services/memberLoginService';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';
import { isPlaceholderEmail, normalizeMemberCode, PLACEHOLDER_EMAIL_DOMAIN } from '@/lib/shared/memberCode';

/**
 * First-time member login: a member enters their HIA code and email, and the
 * username + a temporary password are emailed to them.
 *
 * Only works once per code: after a login has been sent (or an email is already
 * on file) the member must use "Forgot Password" or contact the Secretariat.
 */
export async function POST(req: Request) {
  try {
    const limited = await authRateLimit(req, 'first-login');
    if (limited) return limited;

    const body: unknown = await req.json().catch(() => null);
    const code = isRecord(body) ? normalizeMemberCode(body.code) : null;
    const email = isRecord(body) ? normalizeEmail(body.email) : null;
    if (!code) {
      return NextResponse.json({ error: 'Enter your HIA member code, e.g. HIA01.' }, { status: 400 });
    }
    if (!email) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { memberCode: code },
      select: { id: true, email: true, tempPasswordSentAt: true, mustChangePassword: true },
    });
    if (!user) {
      return NextResponse.json(
        { error: `We could not find member code ${code}. Please check it or contact the HIA Secretariat.` },
        { status: 404 }
      );
    }
    if (!isPlaceholderEmail(user.email) || user.tempPasswordSentAt || !user.mustChangePassword) {
      return NextResponse.json(
        {
          error:
            'Login details for this member code have already been sent. Check your email, use "Forgot Password", or contact the HIA Secretariat.',
          code: 'ALREADY_SENT',
        },
        { status: 409 }
      );
    }

    const emailTaken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (emailTaken) {
      return NextResponse.json(
        { error: 'This email is already used by another HIA account. Please use a different email.' },
        { status: 409 }
      );
    }

    await prisma.user.update({ where: { id: user.id }, data: { email } });

    let results;
    try {
      results = await sendMemberCredentials([user.id], `first-time login request (${code})`);
    } catch (error) {
      results = [{ ok: false, error: error instanceof Error ? error.message : 'Email could not be sent' }];
    }

    if (!results[0]?.ok) {
      // Undo so the member can try again once email works.
      await prisma.user.update({
        where: { id: user.id },
        data: { email: `${code.toLowerCase()}@${PLACEHOLDER_EMAIL_DOMAIN}` },
      });
      console.error('[FIRST LOGIN] Sending failed for', code, results[0]?.error);
      return NextResponse.json(
        { error: 'We could not send the email right now. Please try again later or contact the HIA Secretariat.' },
        { status: 503 }
      );
    }

    await prisma.company.updateMany({
      where: { users: { some: { id: user.id } }, contactEmail: '' },
      data: { contactEmail: email },
    });

    return NextResponse.json({
      success: true,
      message: `Your username and temporary password have been sent to ${email}.`,
    });
  } catch (error) {
    console.error('[FIRST LOGIN] Failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
