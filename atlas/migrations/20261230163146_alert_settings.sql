-- Create "alert_settings" table
CREATE TABLE "alert_settings" (
  "user_id" uuid NOT NULL,
  "kind" text NOT NULL,
  "enabled" boolean NOT NULL,
  "message" character varying(200) NOT NULL,
  "updated_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("user_id", "kind"),
  CONSTRAINT "alert_settings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE NO ACTION ON DELETE CASCADE
);
