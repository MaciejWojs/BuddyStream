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

    if (message.deletedAt === null) {
      return { changed: false, message };
    }
    const deletedBy = await this.chatMessageRepository.findDeletedBy(message.id);
    if (deletedBy?.value === message.authorId.value && actorId.value !== message.authorId.value) {
      throw new ChatError('chat.message.deleted_by_author');
    }
    const restored = message.restore();
    await this.chatMessageRepository.moderate(
      restored,
      new ChatMessageEvent(new ChatMessageEventId(), message.id, actorId, 'restored', new Date())
    );
    await this.events.publish('chat.message.restored', { message: restored });
    return { changed: true, message: restored };
  }
}
