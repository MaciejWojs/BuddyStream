import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageEdit } from '../../domain/entities/ChatMessageEdit';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { IChatMessageEditRepository } from '../../domain/repositories/IChatMessageEdit.repository';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '../../domain/value-objects/ChatMessageEditId';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatAccessPolicy } from '../ChatAccessPolicy';
import { findChatMessage } from '../findChatMessage';

export class EditChatMessage {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly chatMessageEditRepository: IChatMessageEditRepository,
    private readonly chatBlockRepository: IChatBlockRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(
    messageId: ChatMessageId,
    nextBody: ChatMessageBody,
    editedBy: UserId,
    streamId?: StreamId
  ): Promise<{ message: ChatMessage; edit: ChatMessageEdit }> {
    const message = await findChatMessage(this.chatMessageRepository, messageId, streamId);
    const stream = await this.access.liveStream(message.streamId);
    if (message.authorId.value !== editedBy.value) {
      throw new ChatError('chat.message.not_author');
    }
    if (await this.chatBlockRepository.find(stream.channelId, editedBy)) {
      throw new ChatError('chat.user.blocked');
    }

    const edited = message.edit(nextBody, editedBy, new ChatMessageEditId());
    await this.chatMessageRepository.save(edited.message);
    await this.chatMessageEditRepository.save(edited.edit);
    await this.events.publish('chat.message.edited', { message: edited.message });
    return edited;
  }
}
