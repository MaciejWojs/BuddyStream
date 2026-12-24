import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';

export class ListFollowed {
  constructor(private readonly discoveryRepository: IDiscoveryRepository) {}

  execute(followerId: UserId) {
    return this.discoveryRepository.findFollowed(followerId);
  }
}
