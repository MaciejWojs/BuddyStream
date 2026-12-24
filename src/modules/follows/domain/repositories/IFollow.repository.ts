import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Follow } from '../entities/Follow';
import { FollowId } from '../value-objects/FollowId';

export interface IFollowRepository {
  countFollowers(followeeId: UserId): Promise<number>;
  findByFollowerIdAndFolloweeId(followerId: UserId, followeeId: UserId): Promise<Follow | null>;
  findById(id: FollowId): Promise<Follow | null>;
  findFollowerIds(followeeId: UserId): Promise<UserId[]>;
  save(follow: Follow): Promise<void>;
  delete(follow: Follow): Promise<void>;
}
