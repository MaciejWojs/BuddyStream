import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { FollowUser } from './usecases/FollowUser';
import { UnfollowUser } from './usecases/UnfollowUser';

export class FollowUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  followUser() {
    return new FollowUser(this.repositories.followRepository(), this.repositories.userRepository());
  }

  unfollowUser() {
    return new UnfollowUser(this.repositories.followRepository(), this.repositories.userRepository());
  }
}
