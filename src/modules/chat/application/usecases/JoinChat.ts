import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IChatReactionRepository } from '../../domain/repositories/IChatReaction.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { GetChatAccess } from './GetChatAccess';
import { ListRecentChatMessages } from './ListRecentChatMessages';

export class JoinChat {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly getChatAccess: GetChatAccess,
    private readonly listRecentChatMessages: ListRecentChatMessages,
    private readonly chatReactionRepository: IChatReactionRepository
  ) {}

  /** `enter` subscribes the user to the chat. It runs before the reads, so that nothing sent in between is missed. */
  async execute(streamId: StreamId, userId: UserId, enter: () => Promise<void>) {
    await this.access.liveStream(streamId);
    await enter();
    const [messages, access, reactions] = await Promise.all([
      this.listRecentChatMessages.execute(streamId),
      this.getChatAccess.execute(streamId, userId),
      this.chatReactionRepository.summarize(streamId, userId)
    ]);
    return { ...access, messages, reactions };
  }
}
