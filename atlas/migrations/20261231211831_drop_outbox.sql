-- Modify "streams" table
ALTER TABLE "streams" DROP COLUMN "mediaconvert_job_id";
-- Drop "outbox" table
DROP TABLE "outbox";
