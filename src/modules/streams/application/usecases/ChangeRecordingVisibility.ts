import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { findOwnStream } from '../findOwnStream';

/** Shows a recording to everybody, or only to its owner again. */
export class ChangeRecordingVisibility {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository
  ) {}

  async execute(ownerId: UserId, streamId: StreamId, isPublic: boolean) {
    await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);
    await this.streamRepository.change(streamId, (stream) =>
      isPublic ? stream.publishRecording(new Date()) : stream.hideRecording()
    );
  }
}
