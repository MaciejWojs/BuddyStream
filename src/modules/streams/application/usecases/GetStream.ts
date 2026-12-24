import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';

import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { StreamStatus } from '../../domain/value-objects/StreamStatus';

export class GetStream {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(streamId: StreamId) {
    const stream = await this.streamRepository.findById(streamId);
    const channel = stream && (await this.channelRepository.findById(stream.channelId));
    const owner = channel && (await this.userRepository.findById(channel.ownerId));
    if (!owner) {
      throw new StreamError('stream.not_found');
    }
    // The address belongs to the channel, so after the end it would play the next stream.
    const playbackUrl = stream.status === StreamStatus.LIVE ? (channel.ivs?.playbackUrl ?? null) : null;
    return { owner, playbackUrl, stream };
  }
}
