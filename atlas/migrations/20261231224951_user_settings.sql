-- Create "user_settings" table
CREATE TABLE "user_settings" (
  "user_id" uuid NOT NULL,
  "language" text NULL,
  "chat_times" boolean NOT NULL DEFAULT true,
  "chat_large" boolean NOT NULL DEFAULT false,
  "notifies_streams" boolean NOT NULL DEFAULT true,
  "updated_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("user_id"),
  CONSTRAINT "user_settings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE NO ACTION ON DELETE CASCADE
);
