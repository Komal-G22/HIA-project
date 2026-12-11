-- Preserve all existing Programs as public while making future records drafts by default.
ALTER TABLE "Program"
ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Program"
ALTER COLUMN "isPublished" SET DEFAULT false;
