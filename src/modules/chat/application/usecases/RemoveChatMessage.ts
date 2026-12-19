import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageEvent } from '../../domain/entities/ChatMessageEvent';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageEventId } from '../../domain/value-objects/ChatMessageEventId';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { findChatMessage } from '../findChatMessage';

export class RemoveChatMessage {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly events: IDomainEvents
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

    if (message.deletedAt !== null) {
      return { changed: false, message };
    }
    const removed = message.remove();
    await this.chatMessageRepository.moderate(
      removed,
      new ChatMessageEvent(new ChatMessageEventId(), message.id, actorId, 'deleted', new Date())
    );
    await this.events.publish('chat.message.deleted', { message: removed });
    return { changed: true, message: removed };
  }
}
