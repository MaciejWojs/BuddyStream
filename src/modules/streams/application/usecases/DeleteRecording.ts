import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IRecordings } from '@/shared/video/IRecordings';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { findOwnStream } from '../findOwnStream';

export class DeleteRecording {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly recordings?: IRecordings
  ) {}

  async execute(ownerId: UserId, streamId: StreamId) {
    const stream = await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);
    // First the files, so that the owner can try again when the storage does not answer.
    if (stream.recordingKey) {
      await this.recordings?.delete(stream.recordingKey.value);
    }
    await this.streamRepository.change(streamId, (current) => current.removeRecording());
  }
}
