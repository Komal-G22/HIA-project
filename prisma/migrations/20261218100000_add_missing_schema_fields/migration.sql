-- Add schema fields present in Prisma but missing from the checked-in migration chain.
ALTER TABLE "Company"
  ADD COLUMN IF NOT EXISTS "overview" TEXT,
  ADD COLUMN IF NOT EXISTS "gallery" TEXT;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "memberCode" TEXT,
  ADD COLUMN IF NOT EXISTS "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "tempPasswordSentAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "User_memberCode_key"
  ON "User"("memberCode");
