import 'server-only';

import nodemailer, { type Transporter } from 'nodemailer';

/**
 * Sends email through Gmail SMTP.
 *
 * Configure in .env.local:
 *   EMAIL_PROVIDER="gmail"
 *   GMAIL_USER="infinitedust.sui@gmail.com"
 *   GMAIL_APP_PASSWORD="<16-character Google App Password>"
 *
 * A Google App Password is required (Google account → Security → 2-Step
 * Verification → App passwords); the normal Gmail password will not work.
 */
let transporter: Transporter | null = null;

export function isGmailConfigured(): boolean {
  return (
    process.env.EMAIL_PROVIDER === 'gmail' &&
    Boolean(process.env.GMAIL_USER) &&
    Boolean(process.env.GMAIL_APP_PASSWORD)
  );
}

function getTransporter(): Transporter {
  if (!isGmailConfigured()) {
    throw new Error(
      'Gmail is not configured. Set EMAIL_PROVIDER="gmail", GMAIL_USER and GMAIL_APP_PASSWORD in .env.local.'
    );
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      auth: {
        user: process.env.GMAIL_USER,
        pass: (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, ''),
      },
    });
  }
  return transporter;
}

export async function sendGmail(params: { from?: string; to: string; subject: string; html: string; text: string }) {
  const fromName = process.env.EMAIL_FROM_NAME || 'Harohalli Industrial Association';
  await getTransporter().sendMail({
    from: params.from || `"${fromName}" <${process.env.GMAIL_USER}>`,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
  });
}
