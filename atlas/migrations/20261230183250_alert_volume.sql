-- Modify "alert_settings" table
ALTER TABLE "alert_settings" ADD COLUMN "volume" smallint NOT NULL DEFAULT 100;
