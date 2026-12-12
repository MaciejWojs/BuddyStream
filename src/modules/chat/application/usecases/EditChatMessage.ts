import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageEdit } from '../../domain/entities/ChatMessageEdit';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { IChatMessageEditRepository } from '../../domain/repositories/IChatMessageEdit.repository';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '../../domain/value-objects/ChatMessageEditId';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';

export class EditChatMessage {
  constructor(
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly chatMessageEditRepository: IChatMessageEditRepository,
    private readonly streamRepository: IStreamRepository
  ) {}

  async execute(
    messageId: ChatMessageId,
    nextBody: ChatMessageBody,
    editedBy: UserId,
    streamId?: StreamId
  ): Promise<{ message: ChatMessage; edit: ChatMessageEdit }> {
    const message = await this.chatMessageRepository.findById(messageId);
    if (!message || (streamId && message.streamId.value !== streamId.value)) {
      throw new ChatError('chat.message.not_found');
    }

    const stream = await this.streamRepository.findById(message.streamId);
    if (!stream) {
      throw new ChatError('chat.stream.not_found');
    }
    if (stream.status.value !== 'live') {
      throw new ChatError('chat.stream.not_live');
    }
    if (message.authorId.value !== editedBy.value) {
      throw new ChatError('chat.message.not_author');
    }

    const edited = message.edit(nextBody, editedBy, new ChatMessageEditId());
    await this.chatMessageRepository.save(edited.message);
    await this.chatMessageEditRepository.save(edited.edit);
    return edited;
  }
}
