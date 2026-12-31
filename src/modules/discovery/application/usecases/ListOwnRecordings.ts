import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IRecordings } from '@/shared/video/IRecordings';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { getOldestStart } from '../recordings';

export class ListOwnRecordings {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly recordings?: IRecordings
  ) {}

  /** Empty when IVS does not record. */
  async execute(ownerId: UserId) {
    return this.recordings ? this.discoveryRepository.findOwnRecordings(ownerId, getOldestStart(this.recordings)) : [];
  }
}
