import { and, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { followers } from '@/infrastructure/db/schema/followers';

import { FollowInsert, FollowSelect, IFollowDao } from './IFollow.dao';

export class FollowDao implements IFollowDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async countFollowers(followeeId: string) {
    return this.db.$count(followers, eq(followers.followee_id, followeeId));
  }

  async delete(follow: FollowSelect) {
    await this.db.delete(followers).where(eq(followers.id, follow.id));
  }

  async findByFollowerIdAndFolloweeId(followerId: string, followeeId: string) {
    const [follow] = await this.db
      .select()
      .from(followers)
      .where(and(eq(followers.follower_id, followerId), eq(followers.followee_id, followeeId)));
    return follow ?? null;
  }

  async findById(id: string) {
    const [follow] = await this.db.select().from(followers).where(eq(followers.id, id));
    return follow ?? null;
  }

  async findFollowerIds(followeeId: string) {
    const rows = await this.db
      .select({ id: followers.follower_id })
      .from(followers)
      .where(eq(followers.followee_id, followeeId));
    return rows.map((row) => row.id);
  }

  async save(follow: FollowInsert) {
    const [row] = await this.db.insert(followers).values(follow).onConflictDoNothing().returning();
    return row ?? null;
  }
}
