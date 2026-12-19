import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageEvent } from '../../domain/entities/ChatMessageEvent';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageEventId } from '../../domain/value-objects/ChatMessageEventId';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { findChatMessage } from '../findChatMessage';

/** Unlike deleting, being the author is not enough: that would undo the decision of a moderator. */
export class RestoreChatMessage {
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
    await this.access.authorize(actorId, ownerId, 'chat.restore');

    const restored = await this.chatMessageRepository.change(message.id, (current, deletedBy) => {
      if (current.deletedAt === null) {
        return { message: current };
      }
      if (deletedBy?.value === current.authorId.value && actorId.value !== current.authorId.value) {
        throw new ChatError('chat.message.deleted_by_author');
      }
      return {
        event: new ChatMessageEvent(new ChatMessageEventId(), current.id, actorId, 'restored', new Date()),
        message: current.restore()
      };
    });
    const changed = restored.event !== undefined;
    if (changed) {
      await this.events.publish('chat.message.restored', { message: restored.message });
    }
    return { changed, message: restored.message };
  }
}
