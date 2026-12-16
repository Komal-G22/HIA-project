import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { processNextPasswordResetOutboxItem } from '@/backend/services/passwordResetOutbox';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorized(request: Request): boolean {
  const secret = process.env.PASSWORD_RESET_DISPATCHER_SECRET;
  const authorization = request.headers.get('authorization') || '';
  if (!secret || Buffer.byteLength(secret) < 32 || !authorization.startsWith('Bearer ')) return false;
  const provided = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await processNextPasswordResetOutboxItem());
  } catch (error) {
    console.error(
      '[AUTH RESET OUTBOX] Dispatcher request failed:',
      error instanceof Error ? error.name : 'UnknownError'
    );
    return NextResponse.json({ error: 'Outbox processing failed.' }, { status: 503 });
  }
}
