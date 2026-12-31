import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { FindLiveChat } from './FindLiveChat';
import { ListRecentChatMessages } from './ListRecentChatMessages';

/** What the chat of a streamer shows now: nothing unless they are live and public. */
export class ListOverlayMessages {
  constructor(
    private readonly findLiveChat: FindLiveChat,
    private readonly listRecentChatMessages: ListRecentChatMessages
  ) {}

  async execute(streamerId: UserId) {
    const streamId = await this.findLiveChat.execute(streamerId);
    return streamId ? this.listRecentChatMessages.execute(streamId) : [];
  }
}
