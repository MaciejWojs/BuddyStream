import { StreamError } from '@/modules/streams/domain/errors/StreamErrors';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IRecordings } from '@/shared/video/IRecordings';

import { IDiscoveryRepository } from '../../domain/repositories/IDiscovery.repository';
import { getOldestStart } from '../recordings';

export class GetRecording {
  constructor(
    private readonly discoveryRepository: IDiscoveryRepository,
    private readonly recordings?: IRecordings
  ) {}

  async execute(streamId: StreamId, viewerId?: UserId) {
    const recording =
      this.recordings &&
      (await this.discoveryRepository.findRecording(streamId, getOldestStart(this.recordings), viewerId));
    if (!this.recordings || !recording) {
      throw new StreamError('stream.recording.not_found');
    }
    return { ...recording, playbackUrl: this.recordings.getUrl(recording.key) };
  }
}
