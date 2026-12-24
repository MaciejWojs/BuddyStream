import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { withViewers } from '../withViewers';

export class ListLiveStreams {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly viewerCountRepository: IViewerCountRepository
  ) {}

  async execute() {
    return withViewers(await this.discoveryRepository.findLive(), this.viewerCountRepository);
  }
}
