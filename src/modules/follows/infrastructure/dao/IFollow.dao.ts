import { followers } from '@/infrastructure/db/schema/followers';

export type FollowSelect = typeof followers.$inferSelect;

export type FollowInsert = typeof followers.$inferInsert;

export interface IFollowDao {
  countFollowers(followeeId: string): Promise<number>;
  findByFollowerIdAndFolloweeId(followerId: string, followeeId: string): Promise<FollowSelect | null>;
  findById(id: string): Promise<FollowSelect | null>;
  findFollowerIds(followeeId: string): Promise<string[]>;
  save(follow: FollowInsert): Promise<FollowSelect | null>;
  delete(follow: FollowSelect): Promise<void>;
}
