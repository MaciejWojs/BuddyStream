import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { FollowUser } from './usecases/FollowUser';
import { UnfollowUser } from './usecases/UnfollowUser';

export class FollowUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  followUser() {
    return new FollowUser(this.repositories.followRepository(), this.repositories.userRepository(), this.events);
  }

  unfollowUser() {
    return new UnfollowUser(this.repositories.followRepository(), this.repositories.userRepository());
  }
}
