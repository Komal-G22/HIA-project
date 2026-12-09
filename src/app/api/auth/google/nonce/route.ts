import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { authRateLimit } from '@/backend/services/authRateLimit';
import {
  GOOGLE_NONCE_COOKIE,
  GOOGLE_NONCE_COOKIE_PATH,
} from '@/backend/services/googleAuth';

function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const limited = await authRateLimit(request, 'google-nonce');
  if (limited) return limited;
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: 'Google Sign-In is not configured. Use HIA password sign-in.' },
      { status: 503 }
    );
  }

  const nonce = randomBytes(32).toString('base64url');
  const response = NextResponse.json(
    { clientId, nonce },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set(GOOGLE_NONCE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: GOOGLE_NONCE_COOKIE_PATH,
    maxAge: 300,
  });
  return response;
}
