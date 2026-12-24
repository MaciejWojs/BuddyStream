import { randomUUIDv7 } from 'bun';

import { type FollowInsert, type FollowSelect, IFollowDao } from '@/modules/follows/infrastructure/dao/IFollow.dao';

export class FollowDaoTest implements IFollowDao {
  private readonly byId = new Map<string, FollowSelect>();

  private readonly byPair = new Map<string, FollowSelect>();

  readonly rows: FollowSelect[] = [];

  private copy(row: FollowSelect | undefined) {
    return row ? { ...row } : null;
  }

  async countFollowers(followeeId: string) {
    return this.rows.filter((row) => row.followee_id === followeeId).length;
  }

  async delete(follow: FollowSelect) {
    const current = this.byId.get(follow.id);
    if (!current) {
      return;
    }

    this.rows.splice(this.rows.indexOf(current), 1);
    this.byId.delete(current.id);
    this.byPair.delete(this.pairKey(current.follower_id, current.followee_id));
  }

  async findByFollowerIdAndFolloweeId(followerId: string, followeeId: string) {
    return this.copy(this.byPair.get(this.pairKey(followerId, followeeId)));
  }

  async findById(id: string) {
    return this.copy(this.byId.get(id));
  }

  async findFollowerIds(followeeId: string) {
    return this.rows.filter((row) => row.followee_id === followeeId).map((row) => row.follower_id);
  }

  private materialize(data: FollowInsert): FollowSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      follower_id: data.follower_id,
      followee_id: data.followee_id,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  private pairKey(followerId: string, followeeId: string) {
    return `${followerId}:${followeeId}`;
  }

  async save(follow: FollowInsert) {
    const row = this.materialize(follow);
    const pairTaken = this.byPair.has(this.pairKey(row.follower_id, row.followee_id));
    if (row.follower_id === row.followee_id) {
      throw new Error('Failed to save follow');
    }
    if (this.byId.has(row.id) || pairTaken) {
      return null;
    }

    this.rows.push(row);
    this.byId.set(row.id, row);
    this.byPair.set(this.pairKey(row.follower_id, row.followee_id), row);
    return { ...row };
  }
}
