-- Create index "chat_message_events_message_created_at_idx" to table: "chat_message_events"
CREATE INDEX "chat_message_events_message_created_at_idx" ON "chat_message_events" ("message_id", "created_at");
-- Create "chat_blocks" table
CREATE TABLE "chat_blocks" (
  "channel_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "blocked_by" uuid NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "updated_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("channel_id", "user_id"),
  CONSTRAINT "chat_blocks_blocked_by_users_id_fkey" FOREIGN KEY ("blocked_by") REFERENCES "users" ("id") ON UPDATE NO ACTION ON DELETE RESTRICT,
  CONSTRAINT "chat_blocks_channel_id_channels_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "channels" ("id") ON UPDATE NO ACTION ON DELETE CASCADE,
  CONSTRAINT "chat_blocks_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE NO ACTION ON DELETE CASCADE
);
