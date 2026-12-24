import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IChannelRepository } from '../../domain/repositories/IChannel.repository';

export class GetOwnChannel {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly streamRepository: IStreamRepository
  ) {}

  /** `null` when the user has no channel yet. */
  async execute(ownerId: UserId) {
    const channel = await this.channelRepository.findByOwnerId(ownerId);
    return channel && { channel, stream: await this.streamRepository.findActiveByChannelId(channel.id) };
  }
}
