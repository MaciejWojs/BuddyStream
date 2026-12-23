import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Follow } from '../../domain/entities/Follow';
import { FollowId } from '../../domain/value-objects/FollowId';
import { FollowSelect } from '../dao/IFollow.dao';

export class FollowMapper {
  static toDomain(follow: FollowSelect): Follow {
    return new Follow(
      new FollowId(follow.id),
      new UserId(follow.follower_id),
      new UserId(follow.followee_id),
      follow.created_at,
      follow.updated_at
    );
  }

  static toPersistence(follow: Follow) {
    return {
      id: follow.id.value,
      follower_id: follow.followerId.value,
      followee_id: follow.followeeId.value,
      created_at: follow.createdAt,
      updated_at: follow.updatedAt
    };
  }
}
