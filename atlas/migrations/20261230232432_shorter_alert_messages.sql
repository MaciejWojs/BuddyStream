-- Cut the messages that would no longer fit
UPDATE "alert_settings" SET "message" = btrim(left("message", 100)) WHERE length("message") > 100;
-- Modify "alert_settings" table
ALTER TABLE "alert_settings" ALTER COLUMN "message" TYPE character varying(100);
