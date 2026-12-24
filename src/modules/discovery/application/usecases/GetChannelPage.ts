import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';
import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { withViewers } from '../withViewers';

export class GetChannelPage {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly viewerCountRepository: IViewerCountRepository
  ) {}

  async execute(username: string) {
    const channel = await this.discoveryRepository.findChannel(username);
    if (!channel) {
      throw new UserError('user.not_found');
    }
    const live = await this.discoveryRepository.findLiveByOwner(new UserId(channel.owner.id));
    const [stream = null] = await withViewers(live ? [live] : [], this.viewerCountRepository);
    return { ...channel, stream };
  }
}
