import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { authRateLimit } from '@/backend/services/authRateLimit';
import { sendMemberCredentials } from '@/backend/services/memberLoginService';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';
import { isPlaceholderEmail, normalizeMemberCode } from '@/lib/shared/memberCode';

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
      select: {
        id: true,
        email: true,
        role: true,
        tempPasswordSentAt: true,
        mustChangePassword: true,
        company: {
          select: {
            id: true,
            membershipNo: true,
            contactEmail: true,
            status: true,
          },
        },
      },
    });
    if (!user || user.role !== 'MEMBER' || !user.company) {
      return NextResponse.json(
        { error: `We could not find member code ${code}. Please check it or contact the HIA Secretariat.` },
        { status: 404 }
      );
    }
    if (user.company.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Your HIA membership is pending approval or inactive. Please contact the HIA Secretariat.' },
        { status: 403 }
      );
    }
    if (user.tempPasswordSentAt || !user.mustChangePassword) {
      return NextResponse.json(
        {
          error:
            'Login details for this member code have already been sent. Check your email, use "Forgot Password", or contact the HIA Secretariat.',
          code: 'ALREADY_SENT',
        },
        { status: 409 }
      );
    }

    const userRegisteredEmail = !isPlaceholderEmail(user.email) ? normalizeEmail(user.email) : null;
    const companyRegisteredEmail = user.company.contactEmail ? normalizeEmail(user.company.contactEmail) : null;
    const registeredEmail = userRegisteredEmail ?? companyRegisteredEmail;

    // When a registered email already exists on the member or company record, require an exact match
    // so an unauthorized user cannot request another member's credentials.
    if (registeredEmail && email !== registeredEmail) {
      return NextResponse.json(
        {
          error:
            'The email address does not match the registered email for this HIA member code. Please contact the HIA Secretariat.',
        },
        { status: 403 }
      );
    }

    const needsUserEmailBind = isPlaceholderEmail(user.email);
    const originalPlaceholderEmail = user.email;

    if (needsUserEmailBind) {
      const emailTaken = await prisma.user.findFirst({
        where: { email: { equals: email, mode: 'insensitive' }, NOT: { id: user.id } },
        select: { id: true },
      });
      if (emailTaken) {
        return NextResponse.json(
          { error: 'This email is already used by another HIA account. Please use a different email.' },
          { status: 409 }
        );
      }

      const claimed = await prisma.user.updateMany({
        where: {
          id: user.id,
          email: originalPlaceholderEmail,
          tempPasswordSentAt: null,
          mustChangePassword: true,
        },
        data: { email },
      });
      if (claimed.count !== 1) {
        return NextResponse.json(
          {
            error:
              'Login details for this member code have already been sent. Check your email, use "Forgot Password", or contact the HIA Secretariat.',
            code: 'ALREADY_SENT',
          },
          { status: 409 }
        );
      }
    }

    let results;
    try {
      results = await sendMemberCredentials([user.id], `first-time login request (${code})`);
    } catch (error) {
      results = [{ ok: false, error: error instanceof Error ? error.message : 'Email could not be sent' }];
    }

    if (!results[0]?.ok) {
      // Undo placeholder binding so the member can try again once email works.
      if (needsUserEmailBind) {
        await prisma.user.updateMany({
          where: { id: user.id, email, tempPasswordSentAt: null },
          data: { email: originalPlaceholderEmail },
        });
      }
      console.error('[FIRST LOGIN] Sending failed for', code, results[0]?.error);
      return NextResponse.json(
        { error: 'We could not send the email right now. Please try again later or contact the HIA Secretariat.' },
        { status: 503 }
      );
    }

    await prisma.company.updateMany({
      where: { id: user.company.id, contactEmail: '' },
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
