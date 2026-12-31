import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';
import { type IRecordings } from '@/shared/video/IRecordings';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { getOldestStart, MAX_RECORDINGS } from '../recordings';
import { withViewers } from '../withViewers';

const MAX_CHANNELS = APP_CONFIG.domain.limits.search.max_channels;

export class Search {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly viewerCountRepository: IViewerCountRepository,
    private readonly recordings?: IRecordings
  ) {}

  async execute(query: string) {
    const [channels, streams, recordings] = await Promise.all([
      this.discoveryRepository.searchChannels(query, MAX_CHANNELS),
      this.discoveryRepository.searchLive(query),
      this.recordings
        ? this.discoveryRepository.findRecordings({
            limit: MAX_RECORDINGS,
            query,
            since: getOldestStart(this.recordings)
          })
        : []
    ]);
    return { channels, recordings, streams: await withViewers(streams, this.viewerCountRepository) };
  }
}
