
import { NextRequest, NextResponse } from 'next/server';

import {
  translateBatch,
  isSupportedLanguage,
} from '@/backend/services/translationService';
import {
  checkDistributedRateLimit,
  getTrustedClientIp,
} from '@/backend/services/rateLimiter';
import { shouldSkipTranslation } from '@/lib/shared/translationPrivacy';

export const runtime = 'nodejs';

function isValidOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin) return true; // Direct internal / non-browser requests
  try {
    const originHost = new URL(origin).host;
    if (originHost === host) return true;
    if (originHost.includes('localhost') || originHost.includes('127.0.0.1')) return true;
    if (originHost.endsWith('.vercel.app') || originHost.includes('hia')) return true;
    return false;
  } catch {
    return false;
  }
}

type ErrorDetails = {
  name?: unknown;
  code?: unknown;
  errorCode?: unknown;
  message?: unknown;
  cause?: unknown;
};

function getErrorChain(error: unknown): ErrorDetails[] {
  const chain: ErrorDetails[] = [];
  const seen = new Set<object>();
  let current = error;

  while (typeof current === 'object' && current !== null && !seen.has(current) && chain.length < 5) {
    seen.add(current);
    const details = current as ErrorDetails;
    chain.push(details);
    current = details.cause;
  }

  return chain;
}

function getSafeErrorMetadata(error: unknown): { name: string; code?: string } {
  const chain = getErrorChain(error);
  const rawName = chain.find((details) => typeof details.name === 'string')?.name;
  const rawCode = chain
    .map((details) => details.code ?? details.errorCode)
    .find((code) => typeof code === 'string');

  return {
    name:
      typeof rawName === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(rawName)
        ? rawName
        : 'UnknownError',
    ...(typeof rawCode === 'string' && /^[A-Z0-9_]{2,32}$/.test(rawCode)
      ? { code: rawCode }
      : {}),
  };
}

function isDatabaseConnectivityError(error: unknown): boolean {
  const connectivityCodes = new Set([
    'P1001',
    'P1002',
    'P1008',
    'P1017',
    'P2024',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'ENOTFOUND',
    'EAI_AGAIN',
  ]);
  const connectionMessage =
    /can't reach database server|timed out trying to connect|timed out fetching a new connection|connection.{0,30}(refused|reset|timed out|unreachable)|could not translate host name|temporary failure in name resolution/i;

  return getErrorChain(error).some((details) => {
    const code = details.code ?? details.errorCode;
    return (
      (typeof code === 'string' && connectivityCodes.has(code)) ||
      (typeof details.message === 'string' && connectionMessage.test(details.message))
    );
  });
}

export async function POST(request: NextRequest) {
  try {
    // 1. Origin verification
    if (!isValidOrigin(request)) {
      return NextResponse.json(
        { error: 'Cross-origin translation requests are not permitted.' },
        { status: 403 }
      );
    }

    // 2. Distributed IP-based rate limiting (Neon PostgreSQL backed)
    const clientIp = getTrustedClientIp(request);
    const rateCheck = await checkDistributedRateLimit(clientIp, 'translate');
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again shortly.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateCheck.retryAfter ?? 60),
          },
        }
      );
    }

    // 3. Body validation
    const body = await request.json();

    const items = body.items;
    const language = body.language || body.targetLanguage;

    if (!Array.isArray(items) || typeof language !== 'string') {
      return NextResponse.json(
        { error: 'Items and language are required.' },
        { status: 400 }
      );
    }

    const normalizedLanguage = isSupportedLanguage(language) ? language : 'en';

    if (items.length === 0 || items.length > 50) {
      return NextResponse.json(
        { error: 'Provide between 1 and 50 translation items.' },
        { status: 400 }
      );
    }

    const seenKeys = new Set<string>();
    let totalCharacters = 0;

    for (const item of items) {
      if (
        !item ||
        typeof item.key !== 'string' ||
        typeof item.text !== 'string' ||
        !item.key.trim() ||
        item.key.length > 200 ||
        item.text.length > 10000
      ) {
        return NextResponse.json(
          { error: 'Invalid translation item.' },
          { status: 400 }
        );
      }

      if (seenKeys.has(item.key)) {
        return NextResponse.json(
          { error: 'Duplicate translation keys are not allowed.' },
          { status: 400 }
        );
      }

      seenKeys.add(item.key);
      totalCharacters += item.text.length;
    }

    if (totalCharacters > 30000) {
      return NextResponse.json(
        { error: 'Batch exceeds the maximum character limit.' },
        { status: 400 }
      );
    }

    const translations = await translateBatch({
      items,
      language: normalizedLanguage,
    });
    const failedKeys =
      normalizedLanguage === 'kn'
        ? items
            .filter(
              (item: { key: string; text: string }) =>
                !shouldSkipTranslation(item.text) &&
                translations[item.key] === item.text
            )
            .map((item: { key: string }) => item.key)
        : [];

    return NextResponse.json({
      success: true,
      language: normalizedLanguage,
      translations,
      failedKeys,
    });
  } catch (error) {
    const databaseUnavailable = isDatabaseConnectivityError(error);
    const errorCode = databaseUnavailable
      ? 'DATABASE_UNAVAILABLE'
      : 'TRANSLATION_FAILED';
    console.error('[Translate API] Translation request failed', {
      category: errorCode,
      ...getSafeErrorMetadata(error),
    });

    return NextResponse.json(
      {
        error: databaseUnavailable
          ? 'Translation is temporarily unavailable because the database cannot be reached. Please try again shortly.'
          : 'Unable to translate content at the moment.',
        code: errorCode,
      },
      { status: databaseUnavailable ? 503 : 500 }
    );
  }
}
