CREATE TABLE IF NOT EXISTS "ApiRateLimit" (
    "ip" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiRateLimit_pkey" PRIMARY KEY ("ip", "endpoint")
);

CREATE INDEX IF NOT EXISTS "ApiRateLimit_expiresAt_idx"
ON "ApiRateLimit"("expiresAt");
