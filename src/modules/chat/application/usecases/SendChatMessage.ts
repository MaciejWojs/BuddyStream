import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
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
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  /** With the `id` of a message that is already saved, it returns that message and does not send it again. */
  async execute(
    authorId: UserId,
    streamId: StreamId,
    body: ChatMessageBody,
    id = new ChatMessageId()
  ): Promise<ChatMessage> {
    const stream = await this.access.liveStream(streamId);
    const [block, author] = await Promise.all([
      this.chatBlockRepository.find(stream.channelId, authorId),
      this.userRepository.findById(authorId)
    ]);
    if (block) {
      throw new ChatError('chat.user.blocked');
    }
    if (!author) {
      throw new ChatError('chat.user.not_found');
    }

    const message = new ChatMessage(id, streamId, authorId, body, null, new Date(), null);
    const isNew = await this.chatMessageRepository.add(message);
    if (!isNew) {
      return this.findSame(message);
    }
    await this.events.publish('chat.message.sent', { author: author.summarize(), message });
    return message;
  }

  private async findSame({ authorId, body, id, streamId }: ChatMessage) {
    const saved = await this.chatMessageRepository.findById(id);
    const same =
      saved?.authorId.value === authorId.value &&
      saved.streamId.value === streamId.value &&
      saved.body.value === body.value;
    if (!same) {
      throw new ChatError('chat.message.id_taken');
    }
    return saved;
  }
}
