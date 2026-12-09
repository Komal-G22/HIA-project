ALTER TABLE "SiteContent"
ADD COLUMN "title" TEXT,
ADD COLUMN "section" TEXT NOT NULL DEFAULT 'GENERAL',
ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "updatedBy" TEXT;

ALTER TABLE "Translation"
ADD COLUMN "reviewStatus" TEXT NOT NULL DEFAULT 'AUTO',
ADD COLUMN "reviewedText" TEXT,
ADD COLUMN "reviewedBy" TEXT,
ADD COLUMN "reviewedAt" TIMESTAMP(3);

ALTER TABLE "Announcement"
ADD COLUMN "imageUrl" TEXT;

CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "pathname" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "altText" TEXT,
    "isRemoved" BOOLEAN NOT NULL DEFAULT false,
    "uploadedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MediaAsset_key_idx" ON "MediaAsset"("key");
CREATE INDEX "MediaAsset_isRemoved_idx" ON "MediaAsset"("isRemoved");
