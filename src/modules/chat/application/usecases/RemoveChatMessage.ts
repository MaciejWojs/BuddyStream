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

    const removed = await this.chatMessageRepository.change(message.id, (current) =>
      current.deletedAt === null
        ? {
            event: new ChatMessageEvent(new ChatMessageEventId(), current.id, actorId, 'deleted', new Date()),
            message: current.remove()
          }
        : { message: current }
    );
    const changed = removed.event !== undefined;
    if (changed) {
      await this.events.publish('chat.message.deleted', { message: removed.message });
    }
    return { changed, message: removed.message };
  }
}
