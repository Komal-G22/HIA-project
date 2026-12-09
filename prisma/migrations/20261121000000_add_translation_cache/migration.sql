
-- CreateTable
CREATE TABLE "Translation" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "sourceText" TEXT NOT NULL,
    "translatedText" TEXT NOT NULL,
    "sourceHash" TEXT NOT NULL,
    "model" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Translation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Translation_language_idx"
ON "Translation"("language");

-- CreateIndex
CREATE INDEX "Translation_sourceHash_idx"
ON "Translation"("sourceHash");

-- CreateIndex
CREATE UNIQUE INDEX "Translation_key_language_key"
ON "Translation"("key", "language");
