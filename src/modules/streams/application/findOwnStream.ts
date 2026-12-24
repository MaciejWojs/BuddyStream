import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamError } from '../domain/errors/StreamErrors';
import { IStreamRepository } from '../domain/repositories/IStream.repository';
import { StreamId } from '../domain/value-objects/StreamId';

/** Refuses everybody but the owner of the channel. */
export async function findOwnStream(
  streamRepository: IStreamRepository,
  channelRepository: IChannelRepository,
  ownerId: UserId,
  streamId: StreamId
) {
  const stream = await streamRepository.findById(streamId);
  if (!stream) {
    throw new StreamError('stream.not_found');
  }

  const channel = await channelRepository.findById(stream.channelId);
  if (channel?.ownerId.value !== ownerId.value) {
    throw new StreamError('stream.channel.not_found');
  }
  return stream;
}
