import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Channel } from '../../domain/entities/Channel';
import { ChannelError } from '../../domain/errors/ChannelErrors';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { ChannelId } from '../../domain/value-objects/ChannelId';

export class CreateChannel {
  constructor(private readonly channelRepository: IChannelRepository) {}

  async execute(ownerId: UserId): Promise<Channel> {
    const existingChannel = await this.channelRepository.findByOwnerId(ownerId);
    if (existingChannel) {
      throw new ChannelError('channel.already_exists');
    }

    const channel = new Channel(new ChannelId(), ownerId, null, new Date(), null);
    await this.channelRepository.save(channel);
    return channel;
  }
}
