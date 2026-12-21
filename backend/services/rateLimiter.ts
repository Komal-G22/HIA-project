import { isIP } from 'node:net';
import prisma from '../db/client';

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  retryAfter?: number;
}

function getSafeErrorMetadata(error: unknown): { name: string; code?: string } {
  if (typeof error !== 'object' || error === null) {
    return { name: 'UnknownError' };
  }

  const details = error as { name?: unknown; code?: unknown; errorCode?: unknown };
  const code = details.code ?? details.errorCode;
  return {
    name:
      typeof details.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(details.name)
        ? details.name
        : 'UnknownError',
    ...(typeof code === 'string' && /^[A-Z0-9_]{2,32}$/.test(code)
      ? { code }
      : {}),
  };
}

const IN_MEMORY_FALLBACK = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS = 60; // 60 requests per minute
const WINDOW_MS = 60 * 1000;

export function getTrustedClientIp(request: Pick<Request, 'headers'>): string {
  // Vercel overwrites x-forwarded-for; other runtimes expose no trusted peer IP here.
  if (process.env.VERCEL !== '1') return 'unknown';

  const forwarded = request.headers.get('x-forwarded-for')?.trim();
  if (!forwarded || forwarded.includes(',') || !isIP(forwarded)) {
    return 'unknown';
  }
  return forwarded.toLowerCase();
}

/**
 * Distributed rate limiter backed by Neon PostgreSQL atomic upsert.
 * Guarantees shared rate-limiting state across all serverless / worker instances.
 */
export async function checkDistributedRateLimit(
  ip: string,
  endpoint: string = 'translate'
): Promise<RateLimitResult> {
  const expiresAt = new Date(Date.now() + WINDOW_MS);

  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ count: number; expiresAt: Date }>>(
      `
      INSERT INTO "ApiRateLimit" ("ip", "endpoint", "count", "expiresAt")
      VALUES ($1, $2, 1, $3)
      ON CONFLICT ("ip", "endpoint")
      DO UPDATE SET
        "count" = CASE
          WHEN "ApiRateLimit"."expiresAt" < NOW() THEN 1
          ELSE "ApiRateLimit"."count" + 1
        END,
        "expiresAt" = CASE
          WHEN "ApiRateLimit"."expiresAt" < NOW() THEN $3
          ELSE "ApiRateLimit"."expiresAt"
        END
      RETURNING "count", "expiresAt";
      `,
      ip,
      endpoint,
      expiresAt
    );

    if (rows && rows.length > 0) {
      const { count, expiresAt: rowExpiresAt } = rows[0];
      if (count > MAX_REQUESTS) {
        const retryAfter = Math.max(
          1,
          Math.ceil((new Date(rowExpiresAt).getTime() - Date.now()) / 1000)
        );
        return { allowed: false, count, retryAfter };
      }
      return { allowed: true, count };
    }
  } catch (error) {
    console.warn(
      '[RateLimiter] Database rate check failed; using in-memory fallback.',
      getSafeErrorMetadata(error)
    );
  }

  // Resilient fallback to local process memory if database is temporarily unreachable
  const now = Date.now();
  const fallbackKey = `${endpoint}:${ip}`;
  const mem = IN_MEMORY_FALLBACK.get(fallbackKey);
  if (!mem || mem.resetAt < now) {
    IN_MEMORY_FALLBACK.set(fallbackKey, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, count: 1 };
  }
  if (mem.count >= MAX_REQUESTS) {
    const retryAfter = Math.ceil((mem.resetAt - now) / 1000);
    return { allowed: false, count: mem.count, retryAfter };
  }
  mem.count += 1;
  return { allowed: true, count: mem.count };
}
