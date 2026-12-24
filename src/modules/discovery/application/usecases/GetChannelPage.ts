import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';
import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IRecordings } from '@/shared/video/IRecordings';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { getOldestStart, MAX_RECORDINGS } from '../recordings';
import { withViewers } from '../withViewers';

export class GetChannelPage {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly viewerCountRepository: IViewerCountRepository,
    private readonly recordings?: IRecordings
  ) {}

  async execute(username: string) {
    const channel = await this.discoveryRepository.findChannel(username);
    if (!channel) {
      throw new UserError('user.not_found');
    }
    const ownerId = new UserId(channel.owner.id);
    const [live, recordings] = await Promise.all([
      this.discoveryRepository.findLiveByOwner(ownerId),
      this.recordings
        ? this.discoveryRepository.findRecordings({
            limit: MAX_RECORDINGS,
            ownerId,
            since: getOldestStart(this.recordings)
          })
        : []
    ]);
    const [stream = null] = await withViewers(live ? [live] : [], this.viewerCountRepository);
    return { ...channel, recordings, stream };
  }
}
