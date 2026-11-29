import { Follow } from '@/modules/follows/domain/entities/Follow';
import { FollowId } from '@/modules/follows/domain/value-objects/FollowId';
import { FollowInsert, FollowSelect } from '@/modules/follows/infrastructure/dao/IFollow.dao';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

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

  static toPersistence(follow: Follow): FollowInsert {
    return {
      id: follow.id.value,
      follower_id: follow.followerId.value,
      followee_id: follow.followeeId.value,
      created_at: follow.createdAt,
      updated_at: follow.updatedAt
    };
  }
}
