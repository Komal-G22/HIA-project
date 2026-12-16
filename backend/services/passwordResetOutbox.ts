import 'server-only';

import { randomUUID } from 'crypto';
import prisma from '@/backend/db';
import { sendPasswordResetDeliveryEmail } from '@/backend/services/authEmailService';
import { decryptPasswordResetPayload } from '@/backend/services/passwordResetOutboxCrypto';

const LEASE_MS = 2 * 60 * 1000;
const ACTIVE_JOB_STATUSES = ['PENDING', 'PROCESSING', 'UNCERTAIN'] as const;

type ClaimedJob = {
  id: string;
  userId: string;
  tokenId: string;
  requestSequence: number;
  attemptCount: number;
  idempotencyKey: string;
  leaseToken: string;
  encryptedPayload: string;
  providerAcceptedAt: Date | null;
  expiresAt: Date;
};

function retryDelayMs(attempt: number): number {
  return Math.min(5 * 60_000, 5_000 * (2 ** Math.max(0, attempt - 1)));
}

function safeErrorCode(error: unknown): string {
  if (!(error instanceof Error)) return 'DELIVERY_UNCERTAIN';
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return 'PROVIDER_TIMEOUT';
  if (/not configured|must be configured/i.test(error.message)) return 'PROVIDER_CONFIGURATION';
  return 'DELIVERY_UNCERTAIN';
}

async function claimOne(): Promise<ClaimedJob | null> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const accounts = await tx.$queryRaw<Array<{ userId: string }>>`
      SELECT o."userId"
      FROM "PasswordResetOutbox" o
      JOIN "AuthToken" t ON t."id" = o."tokenId"
      WHERE o."status" IN ('PENDING', 'UNCERTAIN', 'PROCESSING')
        AND (o."nextAttemptAt" <= ${now} OR t."usedAt" IS NOT NULL OR t."expiresAt" <= ${now})
        AND (o."leaseExpiresAt" IS NULL OR o."leaseExpiresAt" <= ${now})
        AND NOT EXISTS (
          SELECT 1 FROM "PasswordResetOutbox" busy
          WHERE busy."userId" = o."userId"
            AND busy."id" <> o."id"
            AND busy."status" = 'PROCESSING'
            AND busy."leaseExpiresAt" > ${now}
        )
      ORDER BY o."createdAt" ASC, o."requestSequence" ASC
      LIMIT 1
    `;
    const account = accounts[0];
    if (!account) return null;

    // All state-changing outbox transactions lock User before outbox rows.
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${account.userId} FOR UPDATE`;
    const invalidJobs = await tx.$queryRaw<Array<{ id: string; tokenId: string; usedAt: Date | null }>>`
      SELECT o."id", o."tokenId", t."usedAt"
      FROM "PasswordResetOutbox" o
      JOIN "AuthToken" t ON t."id" = o."tokenId"
      WHERE o."userId" = ${account.userId}
        AND o."status" IN ('PENDING', 'UNCERTAIN', 'PROCESSING')
        AND (o."leaseExpiresAt" IS NULL OR o."leaseExpiresAt" <= ${now})
        AND (t."usedAt" IS NOT NULL OR t."expiresAt" <= ${now})
      FOR UPDATE OF o SKIP LOCKED
    `;
    for (const invalidJob of invalidJobs) {
      const alreadyUsed = Boolean(invalidJob.usedAt);
      await tx.passwordResetOutbox.update({
        where: { id: invalidJob.id },
        data: {
          status: alreadyUsed ? 'SUPERSEDED' : 'FAILED',
          encryptedPayload: null,
          leaseExpiresAt: null,
          leaseToken: null,
          lastErrorCode: alreadyUsed ? 'TOKEN_ALREADY_USED' : 'TOKEN_EXPIRED',
        },
      });
      if (!alreadyUsed) {
        await tx.authToken.updateMany({
          where: { id: invalidJob.tokenId, usedAt: null },
          data: { usedAt: now },
        });
      }
    }
    const activeJob = await tx.passwordResetOutbox.findFirst({
      where: {
        userId: account.userId,
        status: 'PROCESSING',
        leaseExpiresAt: { gt: now },
      },
      select: { id: true },
    });
    if (activeJob) return null;

    const candidates = await tx.$queryRaw<Array<{
      id: string;
      userId: string;
      tokenId: string;
      requestSequence: number;
    }>>`
      SELECT o."id", o."userId", o."tokenId", o."requestSequence"
      FROM "PasswordResetOutbox" o
      JOIN "AuthToken" t ON t."id" = o."tokenId"
      WHERE o."userId" = ${account.userId}
        AND o."status" IN ('PENDING', 'UNCERTAIN', 'PROCESSING')
        AND o."nextAttemptAt" <= ${now}
        AND (o."leaseExpiresAt" IS NULL OR o."leaseExpiresAt" <= ${now})
        AND t."usedAt" IS NULL
        AND t."expiresAt" > ${now}
      ORDER BY o."requestSequence" ASC
      LIMIT 1
      FOR UPDATE OF o SKIP LOCKED
    `;
    const candidate = candidates[0];
    if (!candidate) return null;

    const latest = await tx.passwordResetOutbox.aggregate({
      where: { userId: candidate.userId },
      _max: { requestSequence: true },
    });
    if ((latest._max.requestSequence ?? candidate.requestSequence) > candidate.requestSequence) {
      await tx.passwordResetOutbox.update({
        where: { id: candidate.id },
        data: {
          status: 'SUPERSEDED',
          encryptedPayload: null,
          leaseExpiresAt: null,
          leaseToken: null,
          lastErrorCode: 'SUPERSEDED_BY_NEWER_REQUEST',
        },
      });
      await tx.authToken.updateMany({
        where: { id: candidate.tokenId, usedAt: null },
        data: { usedAt: now },
      });
      return null;
    }

    const leaseToken = randomUUID();
    const claimed = await tx.passwordResetOutbox.update({
      where: { id: candidate.id },
      data: {
        status: 'PROCESSING',
        attemptCount: { increment: 1 },
        leaseExpiresAt: new Date(now.getTime() + LEASE_MS),
        leaseToken,
        lastErrorCode: null,
      },
      select: {
        id: true,
        userId: true,
        tokenId: true,
        requestSequence: true,
        attemptCount: true,
        idempotencyKey: true,
        leaseToken: true,
        encryptedPayload: true,
        providerAcceptedAt: true,
      },
    });
    const token = await tx.authToken.findUnique({
      where: { id: claimed.tokenId },
      select: { expiresAt: true },
    });
    if (!claimed.encryptedPayload || !token) return null;
    return { ...claimed, encryptedPayload: claimed.encryptedPayload, providerAcceptedAt: claimed.providerAcceptedAt, expiresAt: token.expiresAt };
  }, { maxWait: 10000, timeout: 10000 });
}

async function markProviderAccepted(job: ClaimedJob) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${job.userId} FOR UPDATE`;
    const now = new Date();
    const current = await tx.passwordResetOutbox.findUnique({
      where: { id: job.id },
      select: { status: true, providerAcceptedAt: true, leaseToken: true, leaseExpiresAt: true },
    });
    if (!ownsLease(current, job, now)) return false;
    if (current.providerAcceptedAt) return true;
    const result = await tx.passwordResetOutbox.updateMany({
      where: { id: job.id, status: 'PROCESSING', leaseToken: job.leaseToken, leaseExpiresAt: { gt: now } },
      data: {
        providerAcceptedAt: now,
        leaseExpiresAt: new Date(now.getTime() + LEASE_MS),
        nextAttemptAt: now,
      },
    });
    return result.count === 1;
  }, { maxWait: 10000, timeout: 10000 });
}

function ownsLease(
  current: { status: string; leaseToken: string | null; leaseExpiresAt: Date | null } | null,
  job: ClaimedJob,
  now: Date
): boolean {
  return Boolean(
    current?.status === 'PROCESSING' &&
    current.leaseToken === job.leaseToken &&
    current.leaseExpiresAt && current.leaseExpiresAt > now
  );
}

async function markFailed(job: ClaimedJob, code: string) {
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${job.userId} FOR UPDATE`;
    const current = await tx.passwordResetOutbox.findUnique({
      where: { id: job.id },
      select: { status: true, leaseToken: true, leaseExpiresAt: true },
    });
    if (!ownsLease(current, job, now)) return;

    const token = await tx.authToken.findUnique({
      where: { id: job.tokenId },
      select: { expiresAt: true },
    });
    const terminal = !token || token.expiresAt <= now;
    await tx.passwordResetOutbox.updateMany({
      where: { id: job.id, status: 'PROCESSING', leaseToken: job.leaseToken, leaseExpiresAt: { gt: now } },
      data: {
        status: terminal ? 'FAILED' : 'UNCERTAIN',
        ...(terminal ? { encryptedPayload: null } : {}),
        leaseExpiresAt: null,
        leaseToken: null,
        nextAttemptAt: terminal
          ? now
        : new Date(now.getTime() + retryDelayMs(job.attemptCount)),
        lastErrorCode: code,
      },
    });
    if (terminal) {
      await tx.authToken.updateMany({
        where: { id: job.tokenId, usedAt: null },
        data: { usedAt: now },
      });
    }
  }, { maxWait: 10000, timeout: 10000 });
}

async function activateIfCurrent(job: ClaimedJob): Promise<'active' | 'superseded' | 'expired' | 'stale-lease'> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${job.userId} FOR UPDATE`;
    const now = new Date();
    const current = await tx.passwordResetOutbox.findUnique({
      where: { id: job.id },
      select: { status: true, providerAcceptedAt: true, leaseToken: true, leaseExpiresAt: true },
    });
    if (!ownsLease(current, job, now)) return 'stale-lease';
    if (!current.providerAcceptedAt) throw new Error('Delivery acceptance has not been recorded.');

    const token = await tx.authToken.findUnique({
      where: { id: job.tokenId },
      select: { id: true, createdAt: true, expiresAt: true, usedAt: true },
    });
    if (!token || token.usedAt || token.expiresAt <= now) {
      await tx.passwordResetOutbox.updateMany({
        where: { id: job.id, status: 'PROCESSING', leaseToken: job.leaseToken, leaseExpiresAt: { gt: now } },
        data: { status: 'FAILED', encryptedPayload: null, leaseExpiresAt: null, leaseToken: null, lastErrorCode: 'TOKEN_EXPIRED' },
      });
      return 'expired';
    }

    const newerRequest = await tx.passwordResetOutbox.findFirst({
      where: { userId: job.userId, requestSequence: { gt: job.requestSequence } },
      select: { id: true },
    });
    if (newerRequest) {
      await tx.passwordResetOutbox.updateMany({
        where: { id: job.id, status: 'PROCESSING', leaseToken: job.leaseToken, leaseExpiresAt: { gt: now } },
        data: {
          status: 'SUPERSEDED',
          encryptedPayload: null,
          leaseExpiresAt: null,
          leaseToken: null,
          lastErrorCode: 'SUPERSEDED_BY_NEWER_REQUEST',
        },
      });
      await tx.authToken.updateMany({ where: { id: job.tokenId, usedAt: null }, data: { usedAt: now } });
      return 'superseded';
    }

    const olderTokens = await tx.authToken.findMany({
      where: {
        userId: job.userId,
        purpose: 'PASSWORD_RESET',
        id: { not: job.tokenId },
        usedAt: null,
      },
      select: { id: true },
    });
    if (olderTokens.length) {
      const olderIds = olderTokens.map((item) => item.id);
      await tx.authToken.updateMany({
        where: { id: { in: olderIds }, usedAt: null },
        data: { usedAt: now },
      });
      await tx.passwordResetOutbox.updateMany({
        where: { tokenId: { in: olderIds }, status: { in: [...ACTIVE_JOB_STATUSES, 'ACTIVE'] } },
        data: {
          status: 'SUPERSEDED',
          encryptedPayload: null,
          leaseExpiresAt: null,
          leaseToken: null,
          lastErrorCode: 'SUPERSEDED_BY_NEWER_REQUEST',
        },
      });
    }

    await tx.passwordResetOutbox.update({
      where: { id: job.id },
      data: {
        status: 'ACTIVE',
        encryptedPayload: null,
        leaseExpiresAt: null,
        leaseToken: null,
        lastErrorCode: null,
      },
    });
    return 'active';
  }, { maxWait: 10000, timeout: 10000 });
}

export async function processNextPasswordResetOutboxItem(): Promise<{
  processed: boolean;
  outcome?: string;
}> {
  const job = await claimOne();
  if (!job) return { processed: false };

  try {
    if (!job.providerAcceptedAt) {
      const payload = decryptPasswordResetPayload(job.encryptedPayload);
      await sendPasswordResetDeliveryEmail({
        ...payload,
        idempotencyKey: job.idempotencyKey,
      });
      const accepted = await markProviderAccepted(job);
      if (!accepted) return { processed: true, outcome: 'stale-lease' };
    }
    const outcome = await activateIfCurrent(job);
    return { processed: true, outcome };
  } catch (error) {
    const code = safeErrorCode(error);
    try {
      await markFailed(job, code);
    } catch {
      // The lease permits a later worker to retry the same encrypted payload.
    }
    console.error('[AUTH RESET OUTBOX] Delivery attempt failed:', code);
    return { processed: true, outcome: 'retry-scheduled' };
  }
}
