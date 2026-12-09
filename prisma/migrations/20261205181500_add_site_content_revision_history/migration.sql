CREATE TABLE "SiteContentRevision" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "title" TEXT,
    "section" TEXT NOT NULL DEFAULT 'GENERAL',
    "action" TEXT NOT NULL,
    "editedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteContentRevision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SiteContentRevision_key_createdAt_idx"
    ON "SiteContentRevision"("key", "createdAt");
CREATE INDEX "SiteContentRevision_action_createdAt_idx"
    ON "SiteContentRevision"("action", "createdAt");
