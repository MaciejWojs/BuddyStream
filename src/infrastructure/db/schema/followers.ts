import { sql } from 'drizzle-orm';
import { check, index, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { users } from './users';
import { timestamps, uuidv7 } from './utilities';

export const followers = pgTable(
  'followers',
  {
    id: uuidv7().primaryKey(),
    follower_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    followee_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ...timestamps
  },

  (table) => [
    // The unique pair starts with the follower, so it cannot count the followers of a user.
    index('followers_followee_id_idx').on(table.followee_id),
    unique('followers_pair_unique').on(table.follower_id, table.followee_id),
    check('follower_is_not_followee', sql`${table.follower_id} != ${table.followee_id}`)
  ]
);
