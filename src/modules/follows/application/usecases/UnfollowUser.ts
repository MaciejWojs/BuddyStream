import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { FollowError } from '../../domain/errors/FollowErrors';
import { IFollowRepository } from '../../domain/repositories/IFollow.repository';

export class UnfollowUser {
  constructor(
    private readonly followRepository: IFollowRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(followerId: UserId, followeeId: UserId): Promise<void> {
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

    const follow = await this.followRepository.findByFollowerIdAndFolloweeId(followerId, followeeId);
    if (!follow) {
      throw new FollowError('follow.not_following');
    }

    await this.followRepository.delete(follow);
  }
}
