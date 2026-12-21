if (typeof window !== 'undefined') {
  throw new Error('Database client cannot be imported into a browser environment.');
}

import { PrismaClient } from '@prisma/client';

const CONNECTION_RETRY_CODES = new Set(['P1001']);
const READ_ONLY_ACTIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
]);
const CONNECTION_RETRY_DELAY_MS = 750;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaConnectionRetryMiddlewareInstalled?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

function getConnectionRetryCode(error: unknown): string | undefined {
  const seen = new Set<object>();
  let current = error;

  while (typeof current === 'object' && current !== null && !seen.has(current)) {
    seen.add(current);
    const details = current as {
      code?: unknown;
      errorCode?: unknown;
      cause?: unknown;
    };
    for (const code of [details.code, details.errorCode]) {
      if (typeof code === 'string' && CONNECTION_RETRY_CODES.has(code)) {
        return code;
      }
    }
    current = details.cause;
  }

  return undefined;
}

if (!globalForPrisma.prismaConnectionRetryMiddlewareInstalled) {
  prisma.$use(async (params, next) => {
    try {
      return await next(params);
    } catch (error) {
      const code = getConnectionRetryCode(error);
      if (
        code !== 'P1001' ||
        params.runInTransaction ||
        !READ_ONLY_ACTIONS.has(params.action)
      ) {
        throw error;
      }

      console.warn('[Prisma] Connection failed before query execution; retrying once.', {
        code,
        delayMs: CONNECTION_RETRY_DELAY_MS,
      });
      await new Promise((resolve) => setTimeout(resolve, CONNECTION_RETRY_DELAY_MS));

      try {
        return await next(params);
      } catch (retryError) {
        console.error('[Prisma] Database connection retry failed.', {
          code: getConnectionRetryCode(retryError) ?? 'NON_CONNECTION_ERROR',
          originalCode: code,
        });
        throw retryError;
      }
    }
  });
  globalForPrisma.prismaConnectionRetryMiddlewareInstalled = true;
}

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export function isMissingColumnError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2022'
  );
}

export default prisma;
