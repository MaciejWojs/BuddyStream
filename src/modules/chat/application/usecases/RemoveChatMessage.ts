import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { findChatMessage } from '../findChatMessage';

export class RemoveChatMessage {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatMessageRepository: IChatMessageRepository
  ) {}

  async execute(
    messageId: ChatMessageId,
    actorId: UserId,
    streamId?: StreamId
  ): Promise<{ changed: boolean; message: ChatMessage }> {
    const message = await findChatMessage(this.chatMessageRepository, messageId, streamId);
    const { ownerId } = await this.access.moderatedStream(message.streamId);
    if (message.authorId.value !== actorId.value) {
      await this.access.authorize(actorId, ownerId, 'chat.delete');
    }

    const changed = message.deletedAt === null;
    const removed = message.remove();
    await this.chatMessageRepository.save(removed);
    return { changed, message: removed };
  }
}
