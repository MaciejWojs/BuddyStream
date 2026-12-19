import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

export class SendChatMessage {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatMessageRepository: IChatMessageRepository,
    private readonly chatBlockRepository: IChatBlockRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(authorId: UserId, streamId: StreamId, body: ChatMessageBody): Promise<ChatMessage> {
    const stream = await this.access.liveStream(streamId);
    if (await this.chatBlockRepository.find(stream.channelId, authorId)) {
      throw new ChatError('chat.user.blocked');
    }

    const message = new ChatMessage(new ChatMessageId(), streamId, authorId, body, null, new Date(), null);
    await this.chatMessageRepository.save(message);
    await this.events.publish('chat.message.sent', { message });
    return message;
  }
}
