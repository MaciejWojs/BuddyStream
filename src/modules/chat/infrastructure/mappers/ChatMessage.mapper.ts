import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatMessageSelect } from '../dao/IChatMessage.dao';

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
