-- Modify "channels" table
ALTER TABLE "channels" ADD COLUMN "publishes_recordings" boolean NOT NULL DEFAULT false, ADD COLUMN "publishes_streams" boolean NOT NULL DEFAULT false;
