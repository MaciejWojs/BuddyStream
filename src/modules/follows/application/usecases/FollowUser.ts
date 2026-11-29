import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Follow } from '../../domain/entities/Follow';
import { FollowError } from '../../domain/errors/FollowErrors';
import { IFollowRepository } from '../../domain/repositories/IFollow.repository';
import { FollowId } from '../../domain/value-objects/FollowId';

export class FollowUser {
  constructor(
    private readonly followRepository: IFollowRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(followerId: UserId, followeeId: UserId): Promise<void> {
    const follow = new Follow(new FollowId(), followerId, followeeId, new Date(), null);

    const [follower, followee] = await Promise.all([
      this.userRepository.findById(followerId),
      this.userRepository.findById(followeeId)
    ]);

    if (!follower) {
      throw new FollowError('follow.follower_not_found');
    }
    if (!followee) {
      throw new FollowError('follow.followee_not_found');
    }

    const existingFollow = await this.followRepository.findByFollowerIdAndFolloweeId(followerId, followeeId);
    if (existingFollow) {
      throw new FollowError('follow.already_exists');
    }

    await this.followRepository.save(follow);
  }
}
