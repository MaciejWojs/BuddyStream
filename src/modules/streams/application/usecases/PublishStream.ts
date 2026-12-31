import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { findOwnStream } from '../findOwnStream';
import { AnnounceStream } from './AnnounceStream';

/** Shows a live stream to everybody. There is no way back: the owner stops the broadcast instead. */
export class PublishStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly announceStream: AnnounceStream
  ) {}

  async execute(ownerId: UserId, streamId: StreamId) {
    await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);
    const stream = await this.streamRepository.change(streamId, (current) => current.publish(new Date()));
    try {
      await this.announceStream.execute(stream);
    } catch (error) {
      // The stream is public either way.
      console.error('stream announcement failed', stream.id.value, error);
    }
    return stream;
  }
}
