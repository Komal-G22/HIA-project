import 'server-only';

import { createHash, randomBytes } from 'crypto';
import prisma from '@/backend/db';
import { sendGmail } from '@/backend/services/mailer';

export type AuthTokenPurpose = 'EMAIL_VERIFICATION' | 'PASSWORD_SETUP' | 'PASSWORD_RESET';

const TOKEN_EXPIRY_CONFIG: Record<
  AuthTokenPurpose,
  { env: string; fallback: number; maximum: number; unitMs: number }
> = {
  EMAIL_VERIFICATION: {
    env: 'EMAIL_VERIFICATION_TTL_HOURS',
    fallback: 24,
    maximum: 168,
    unitMs: 60 * 60 * 1000,
  },
  PASSWORD_SETUP: {
    env: 'PASSWORD_SETUP_TTL_MINUTES',
    fallback: 30,
    maximum: 120,
    unitMs: 60 * 1000,
  },
  PASSWORD_RESET: {
    env: 'PASSWORD_RESET_TTL_MINUTES',
    fallback: 30,
    maximum: 120,
    unitMs: 60 * 1000,
  },
};

function getTokenExpiryMs(purpose: AuthTokenPurpose): number {
  const config = TOKEN_EXPIRY_CONFIG[purpose];
  const raw = process.env[config.env];
  const duration = raw === undefined ? config.fallback : Number(raw);
  if (!Number.isFinite(duration) || duration < 1 || duration > config.maximum) {
    throw new Error(`${config.env} must be between 1 and ${config.maximum}.`);
  }
  return duration * config.unitMs;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url) throw new Error('NEXT_PUBLIC_SITE_URL is not configured.');
  return url.replace(/\/+$/, '');
}

function renderEmail(params: {
  name: string;
  title: string;
  message: string;
  buttonLabel: string;
  link: string;
  expiry: string;
}) {
  const name = escapeHtml(params.name);
  const title = escapeHtml(params.title);
  const message = escapeHtml(params.message);
  const buttonLabel = escapeHtml(params.buttonLabel);
  const link = escapeHtml(params.link);
  const expiry = escapeHtml(params.expiry);
  const logo = escapeHtml(
    `${getBaseUrl()}/hia-logo.jpeg`
  );
  const html = `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border-radius:16px;overflow:hidden"><tr><td style="background:#071b3a;padding:24px 32px;text-align:center"><img src="${logo}" alt="Harohalli Industrial Association" width="72" height="72" style="object-fit:contain;border-radius:8px"><h1 style="color:#fff;font-size:20px;margin:12px 0 0">Harohalli Industrial Association</h1></td></tr><tr><td style="padding:32px"><h2 style="font-size:22px;margin:0 0 16px">${title}</h2><p style="font-size:15px;line-height:1.6">Hello ${name},</p><p style="font-size:15px;line-height:1.6">${message}</p><p style="text-align:center;margin:28px 0"><a href="${link}" style="display:inline-block;background:#84cc16;color:#071b3a;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px">${buttonLabel}</a></p><p style="font-size:13px;line-height:1.6;color:#475569">This secure link expires in ${expiry} and can only be used once. If the button does not work, copy this link into your browser:</p><p style="font-size:12px;line-height:1.5;word-break:break-all;color:#1d4ed8">${link}</p><p style="font-size:13px;line-height:1.6;color:#475569">If you did not request this, you can ignore this email.</p></td></tr><tr><td style="background:#f8fafc;padding:20px 32px;font-size:12px;line-height:1.5;color:#64748b">Harohalli Industrial Association (HIA)<br>Harohalli Industrial Area, Karnataka</td></tr></table></td></tr></table></body></html>`;
  const text = `${params.title}\n\nHello ${params.name},\n\n${params.message}\n\n${params.buttonLabel}: ${params.link}\n\nThis secure link expires in ${params.expiry} and can only be used once.`;
  return { html, text };
}

async function sendEmail(params: {
  to: string;
  subject: string;
  name: string;
  title: string;
  message: string;
  buttonLabel: string;
  link: string;
  expiry: string;
}) {
  const provider = process.env.EMAIL_PROVIDER;
  if (provider === 'gmail') {
    const { html, text } = renderEmail(params);
    await sendGmail({ to: params.to, subject: params.subject, html, text });
    return;
  }
  if (provider !== 'resend') {
    throw new Error(
      'Email provider is not configured. Set EMAIL_PROVIDER=gmail (with GMAIL_USER and GMAIL_APP_PASSWORD) or EMAIL_PROVIDER=resend.'
    );
  }
  const apiKey = process.env.EMAIL_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error('EMAIL_API_KEY and EMAIL_FROM must be configured for Resend.');
  }

  const { html, text } = renderEmail(params);
  const fromName = process.env.EMAIL_FROM_NAME || 'Harohalli Industrial Association';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${from}>`,
      to: [params.to],
      subject: params.subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    console.error('[AUTH EMAIL] Provider request failed:', {
      status: response.status,
    });
    throw new Error('The email provider could not deliver the message.');
  }
}

export async function createAuthToken(userId: string, purpose: AuthTokenPurpose) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + getTokenExpiryMs(purpose));

  await prisma.authToken.updateMany({
    where: { userId, purpose, usedAt: null },
    data: { usedAt: new Date() },
  });
  await prisma.authToken.create({
    data: { userId, purpose, tokenHash, expiresAt },
  });

  return { token, expiresAt };
}

export async function findAuthToken(token: string, purpose: AuthTokenPurpose) {
  if (!token || token.length > 200) return null;
  return prisma.authToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  }).then((record) => {
    if (
      !record ||
      record.purpose !== purpose ||
      record.usedAt ||
      record.expiresAt <= new Date()
    ) {
      return null;
    }
    return record;
  });
}

export async function consumeAuthToken(id: string): Promise<boolean> {
  const result = await prisma.authToken.updateMany({
    where: {
      id,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { usedAt: new Date() },
  });
  return result.count === 1;
}

export async function sendVerificationEmail(user: {
  id: string;
  email: string;
  name: string;
}) {
  const { token, expiresAt } = await createAuthToken(user.id, 'EMAIL_VERIFICATION');
  const link = `${getBaseUrl()}/auth/verify?token=${encodeURIComponent(token)}`;
  const expiryHours = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 3600000));
  await sendEmail({
    to: user.email,
    name: user.name,
    subject: 'Verify your HIA account',
    title: 'Verify your email address',
    message: 'Welcome to the HIA portal. Verify your email address to activate your account and create your password.',
    buttonLabel: 'Verify Email',
    link,
    expiry: `${expiryHours} hour${expiryHours === 1 ? '' : 's'}`,
  });
}

export async function sendPasswordResetEmail(user: {
  id: string;
  email: string;
  name: string;
}) {
  const { token, expiresAt } = await createAuthToken(user.id, 'PASSWORD_RESET');
  const link = `${getBaseUrl()}/auth/reset-password?token=${encodeURIComponent(token)}`;
  const expiryMinutes = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 60000));
  await sendEmail({
    to: user.email,
    name: user.name,
    subject: 'Reset your HIA portal password',
    title: 'Password reset requested',
    message: 'We received a request to reset the password for your HIA portal account.',
    buttonLabel: 'Reset Password',
    link,
    expiry: `${expiryMinutes} minutes`,
  });
}

export async function sendPasswordSetupEmail(user: {
  id: string;
  email: string;
  name: string;
}) {
  const { token, expiresAt } = await createAuthToken(user.id, 'PASSWORD_SETUP');
  const link = `${getBaseUrl()}/auth/password-setup?token=${encodeURIComponent(token)}`;
  const expiryMinutes = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 60000));
  await sendEmail({
    to: user.email,
    name: user.name,
    subject: 'Create your HIA portal password',
    title: 'Set up your HIA portal password',
    message: 'Your HIA account is ready. Create a password to access the portal.',
    buttonLabel: 'Create Password',
    link,
    expiry: `${expiryMinutes} minutes`,
  });
}

export async function sendPasswordSetupLink(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, emailVerified: true, passwordSetupComplete: true },
  });
  if (!user || !user.emailVerified || user.passwordSetupComplete) return false;
  await sendPasswordSetupEmail(user);
  return true;
}
