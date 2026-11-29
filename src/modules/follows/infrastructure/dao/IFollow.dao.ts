import { followers } from '@/infrastructure/db/schema/followers';

export type FollowSelect = typeof followers.$inferSelect;

export type FollowInsert = typeof followers.$inferInsert;

export interface IFollowDao {
  findByFollowerIdAndFolloweeId(followerId: string, followeeId: string): Promise<FollowSelect | null>;
  findById(id: string): Promise<FollowSelect | null>;
  save(follow: FollowInsert): Promise<FollowSelect>;
  delete(follow: FollowSelect): Promise<void>;
}
