import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** The stream of a streamer whose chat is open now: `null` unless they are live and public. */
export class FindLiveChat {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly access: ChatAccessPolicy
  ) {}

  async execute(streamerId: UserId) {
    const channel = await this.channelRepository.findByOwnerId(streamerId);
    return channel && this.access.liveStreamId(channel.id);
  }
}
