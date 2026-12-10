import 'server-only';

import { randomInt } from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { sendGmail, isGmailConfigured } from '@/backend/services/mailer';
import { escapeHtml, getBaseUrl } from '@/backend/services/authEmailService';
import { isPlaceholderEmail } from '@/lib/shared/memberCode';

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';

/** 12-character temporary password with upper, lower and digits (no look-alike characters). */
export function generateTemporaryPassword(): string {
  const all = UPPER + LOWER + DIGITS;
  const chars = [
    UPPER[randomInt(UPPER.length)],
    LOWER[randomInt(LOWER.length)],
    DIGITS[randomInt(DIGITS.length)],
    ...Array.from({ length: 9 }, () => all[randomInt(all.length)]),
  ];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function renderCredentialsEmail(params: { companyName: string; code: string; password: string; loginUrl: string }) {
  const companyName = escapeHtml(params.companyName);
  const code = escapeHtml(params.code);
  const password = escapeHtml(params.password);
  const loginUrl = escapeHtml(params.loginUrl);
  const html = `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden"><tr><td style="background:#071b3a;padding:24px 32px;text-align:center"><h1 style="color:#fff;font-size:20px;margin:0">Harohalli Industrial Association</h1></td></tr><tr><td style="padding:32px"><h2 style="font-size:22px;margin:0 0 16px">Your HIA member portal login</h2><p style="font-size:15px;line-height:1.6">Dear ${companyName},</p><p style="font-size:15px;line-height:1.6">Your account on the HIA member portal is ready. Sign in with the details below. You will be asked to choose your own password the first time you sign in.</p><table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;width:100%"><tr><td style="padding:16px 20px;font-size:15px;line-height:1.9">Username (member code): <strong>${code}</strong><br>Temporary password: <strong style="font-family:Consolas,monospace;font-size:16px">${password}</strong></td></tr></table><p style="text-align:center;margin:28px 0"><a href="${loginUrl}" style="display:inline-block;background:#84cc16;color:#071b3a;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px">Sign in to the member portal</a></p><p style="font-size:13px;line-height:1.6;color:#475569">If the button does not work, open ${loginUrl}. Please do not share this password. If you did not expect this email, contact the HIA Secretariat.</p></td></tr><tr><td style="background:#f8fafc;padding:20px 32px;font-size:12px;line-height:1.5;color:#64748b">Harohalli Industrial Association (HIA)<br>Harohalli Industrial Area, Karnataka</td></tr></table></td></tr></table></body></html>`;
  const text = `Your HIA member portal login\n\nDear ${params.companyName},\n\nUsername (member code): ${params.code}\nTemporary password: ${params.password}\n\nSign in at ${params.loginUrl}. You will be asked to choose your own password the first time you sign in.\n\nHarohalli Industrial Association`;
  return { html, text };
}

export type SendResult = { id: string; code: string | null; ok: boolean; error?: string };

/**
 * Gives each member a new temporary password and emails it with their member code.
 * The password is only changed after the email has been accepted by Gmail.
 */
export async function sendMemberCredentials(userIds: string[], adminEmail: string): Promise<SendResult[]> {
  if (!isGmailConfigured()) {
    throw new Error(
      'Email is not set up yet. Add GMAIL_APP_PASSWORD (and EMAIL_PROVIDER="gmail") to .env.local, then restart the server.'
    );
  }
  const users = await prisma.user.findMany({
    where: { id: { in: userIds }, memberCode: { not: null } },
    select: { id: true, email: true, memberCode: true, name: true, company: { select: { name: true } } },
  });
  const loginUrl = `${getBaseUrl()}/auth`;
  const results: SendResult[] = [];

  for (const user of users) {
    if (isPlaceholderEmail(user.email)) {
      results.push({ id: user.id, code: user.memberCode, ok: false, error: 'No email address on file' });
      continue;
    }
    const password = generateTemporaryPassword();
    try {
      const { html, text } = renderCredentialsEmail({
        companyName: user.company?.name || user.name,
        code: user.memberCode!,
        password,
        loginUrl,
      });
      await sendGmail({ to: user.email, subject: 'Your HIA member portal login', html, text });
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: await bcrypt.hash(password, 12),
          mustChangePassword: true,
          tempPasswordSentAt: new Date(),
        },
      });
      results.push({ id: user.id, code: user.memberCode, ok: true });
    } catch (error) {
      console.error('[MEMBER LOGIN EMAIL] Failed for', user.memberCode, error instanceof Error ? error.message : error);
      results.push({ id: user.id, code: user.memberCode, ok: false, error: 'Email could not be sent' });
    }
  }

  const sent = results.filter((r) => r.ok).map((r) => r.code);
  if (sent.length > 0) {
    await prisma.auditLog.create({
      data: {
        action: 'MEMBER_TEMP_PASSWORDS_SENT',
        performedBy: adminEmail,
        details: `Temporary passwords emailed to: ${sent.join(', ')}`,
      },
    });
  }
  return results;
}
