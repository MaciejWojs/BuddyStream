import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

export class SendChatMessage {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatMessageRepository: IChatMessageRepository
  ) {}

  async execute(authorId: UserId, streamId: StreamId, body: ChatMessageBody): Promise<ChatMessage> {
    await this.access.liveStream(streamId);

    const message = new ChatMessage(new ChatMessageId(), streamId, authorId, body, null, new Date(), null);
    await this.chatMessageRepository.save(message);
    return message;
  }
}
