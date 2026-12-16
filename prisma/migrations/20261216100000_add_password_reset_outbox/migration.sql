CREATE TYPE "PasswordResetOutboxStatus" AS ENUM (
  'PENDING',
  'PROCESSING',
  'UNCERTAIN',
  'ACTIVE',
  'FAILED',
  'SUPERSEDED'
);

CREATE TABLE "PasswordResetOutbox" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenId" TEXT NOT NULL,
  "requestSequence" INTEGER NOT NULL,
  "status" "PasswordResetOutboxStatus" NOT NULL DEFAULT 'PENDING',
  "encryptedPayload" TEXT,
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leaseExpiresAt" TIMESTAMP(3),
  "leaseToken" TEXT,
  "providerAcceptedAt" TIMESTAMP(3),
  "idempotencyKey" TEXT NOT NULL,
  "lastErrorCode" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "PasswordResetOutbox_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordResetOutbox_tokenId_key"
  ON "PasswordResetOutbox"("tokenId");
CREATE UNIQUE INDEX "PasswordResetOutbox_idempotencyKey_key"
  ON "PasswordResetOutbox"("idempotencyKey");
CREATE UNIQUE INDEX "PasswordResetOutbox_userId_requestSequence_key"
  ON "PasswordResetOutbox"("userId", "requestSequence");
CREATE INDEX "PasswordResetOutbox_status_nextAttemptAt_idx"
  ON "PasswordResetOutbox"("status", "nextAttemptAt");
CREATE INDEX "PasswordResetOutbox_userId_status_leaseExpiresAt_idx"
  ON "PasswordResetOutbox"("userId", "status", "leaseExpiresAt");

ALTER TABLE "PasswordResetOutbox"
  ADD CONSTRAINT "PasswordResetOutbox_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PasswordResetOutbox"
  ADD CONSTRAINT "PasswordResetOutbox_tokenId_fkey"
  FOREIGN KEY ("tokenId") REFERENCES "AuthToken"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
