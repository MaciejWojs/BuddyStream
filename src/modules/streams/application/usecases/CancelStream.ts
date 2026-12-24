import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { findOwnStream } from '../findOwnStream';

/** Deletes a stream that has not started, so that the channel can have another one. */
export class CancelStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository
  ) {}

  async execute(ownerId: UserId, streamId: StreamId) {
    await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);

    // The signal may have arrived in the meantime.
    if (!(await this.streamRepository.deleteReady(streamId))) {
      throw new StreamError('stream.already_started');
    }
  }
}
