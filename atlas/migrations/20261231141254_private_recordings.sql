-- Modify "streams" table
ALTER TABLE "streams" ADD COLUMN "recording_published_at" timestamptz NULL;
-- Until now every recording was public
UPDATE "streams" SET "recording_published_at" = "published_at" WHERE "recording_status" IS NOT NULL;
