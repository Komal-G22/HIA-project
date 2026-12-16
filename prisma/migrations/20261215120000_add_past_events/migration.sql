-- Extend existing events with optional historical-event details.
-- Existing event rows retain their current values and default to UPCOMING.
ALTER TABLE "Event"
  ALTER COLUMN "bannerImage" DROP NOT NULL,
  ALTER COLUMN "description" SET DEFAULT '',
  ALTER COLUMN "startTime" SET DEFAULT '',
  ALTER COLUMN "endTime" SET DEFAULT '',
  ALTER COLUMN "venue" DROP NOT NULL,
  ALTER COLUMN "registrationClosingDate" DROP NOT NULL,
  ALTER COLUMN "highlights" SET DEFAULT '',
  ALTER COLUMN "organizerInfo" SET DEFAULT '',
  ADD COLUMN "eventType" TEXT NOT NULL DEFAULT 'UPCOMING',
  ADD COLUMN "gallery" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "dignitaries" TEXT,
  ADD COLUMN "attendeeInfo" TEXT;
