import 'server-only';

import { NextResponse } from 'next/server';
import { checkDistributedRateLimit, getTrustedClientIp } from './rateLimiter';

export async function authRateLimit(
  request: Request,
  endpoint: string
): Promise<NextResponse | null> {
  const ip = getTrustedClientIp(request);
  const result = await checkDistributedRateLimit(`${endpoint}:${ip}`, 'auth');
  if (result.allowed) return null;

  return NextResponse.json(
    { error: 'Too many account requests. Please try again shortly.' },
    {
      status: 429,
      headers: { 'Retry-After': String(result.retryAfter ?? 60) },
    }
  );
}
