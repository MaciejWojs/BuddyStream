import { type IRecordings } from '@/shared/video/IRecordings';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { getOldestStart, MAX_RECORDINGS } from '../recordings';

export class ListRecordings {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly recordings?: IRecordings
  ) {}

  /** Empty when IVS does not record. */
  async execute() {
    return this.recordings
      ? this.discoveryRepository.findRecordings({ limit: MAX_RECORDINGS, since: getOldestStart(this.recordings) })
      : [];
  }
}
