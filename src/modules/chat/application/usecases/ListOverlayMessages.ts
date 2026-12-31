import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { ListRecentChatMessages } from './ListRecentChatMessages';

/** What the chat of a streamer shows now: nothing unless they are live and public. */
export class ListOverlayMessages {
  constructor(
    private readonly channelRepository: IChannelRepository,
    private readonly access: ChatAccessPolicy,
    private readonly listRecentChatMessages: ListRecentChatMessages
  ) {}

  async execute(streamerId: UserId) {
    const channel = await this.channelRepository.findByOwnerId(streamerId);
    const streamId = channel && (await this.access.liveStreamId(channel.id));
    return streamId ? this.listRecentChatMessages.execute(streamId) : [];
  }
}
