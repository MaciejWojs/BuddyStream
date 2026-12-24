-- Modify "users" table
ALTER TABLE "users" DROP CONSTRAINT "users_username_key";
-- Create index "users_username_lower_idx" to table: "users"
CREATE UNIQUE INDEX "users_username_lower_idx" ON "users" ((lower((username)::text)));
