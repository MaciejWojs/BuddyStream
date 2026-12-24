import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { withViewers } from '../withViewers';

const MAX_CHANNELS = 20;

export class Search {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly viewerCountRepository: IViewerCountRepository
  ) {}

  async execute(query: string) {
    const [channels, streams] = await Promise.all([
      this.discoveryRepository.searchChannels(query, MAX_CHANNELS),
      this.discoveryRepository.searchLive(query)
    ]);
    return { channels, streams: await withViewers(streams, this.viewerCountRepository) };
  }
}
