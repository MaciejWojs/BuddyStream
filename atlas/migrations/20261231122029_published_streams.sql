-- Modify "streams" table
ALTER TABLE "streams" ADD COLUMN "published_at" timestamptz NULL;
-- Until now every stream was public from its start
UPDATE "streams" SET "published_at" = "started_at" WHERE "started_at" IS NOT NULL;
