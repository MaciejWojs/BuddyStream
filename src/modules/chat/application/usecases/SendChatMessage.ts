import { IStreamRepository } from '@/modules/streams/domain/repositories/IStream.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';

export class SendChatMessage {
  constructor(
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly streamRepository: IStreamRepository
  ) {}

  async execute(authorId: UserId, streamId: StreamId, body: ChatMessageBody): Promise<ChatMessage> {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new ChatError('chat.stream.not_found');
    }
    if (stream.status.value !== 'live') {
      throw new ChatError('chat.stream.not_live');
    }

    const message = new ChatMessage(new ChatMessageId(), streamId, authorId, body, null, new Date(), null);
    await this.chatMessageRepository.save(message);
    return message;
  }
}
