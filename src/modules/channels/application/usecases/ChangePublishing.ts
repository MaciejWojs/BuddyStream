import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChannelError } from '../../domain/errors/ChannelErrors';
import { IChannelRepository } from '../../domain/repositories/IChannel.repository';
import { type Publishing } from '../../domain/value-objects/Publishing';

/** Applies to the next stream and to the recordings that are not ready yet. */
export class ChangePublishing {
  constructor(private readonly channelRepository: IChannelRepository) {}

  async execute(ownerId: UserId, publishing: Publishing) {
    const channel = await this.channelRepository.findByOwnerId(ownerId);
    if (!channel) {
      throw new ChannelError('channel.not_found');
    }
    await this.channelRepository.change(channel.id, async (current) => current.changePublishing(publishing));
  }
}
