import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { ChatMessageSelect } from '@/modules/chat/infrastructure/dao/IChatMessage.dao';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export class ChatMessageMapper {
  static toDomain(message: ChatMessageSelect): ChatMessage {
    return new ChatMessage(
      new ChatMessageId(message.id),
      new StreamId(message.stream_id),
      new UserId(message.user_id),
      new ChatMessageBody(message.body),
      message.deleted_at,
      message.created_at,
      message.updated_at
    );
  }

  static toPersistence(message: ChatMessage): ChatMessageSelect {
    return {
      id: message.id.value,
      stream_id: message.streamId.value,
      user_id: message.authorId.value,
      body: message.body.value,
      deleted_at: message.deletedAt,
      created_at: message.createdAt,
      updated_at: message.updatedAt
    };
  }
}
