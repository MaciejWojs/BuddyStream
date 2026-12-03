import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageEdit } from '@/modules/chat/domain/entities/ChatMessageEdit';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '@/modules/chat/domain/value-objects/ChatMessageEditId';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { ChatMessageEditSelect, ChatMessageSelect } from '@/modules/chat/infrastructure/dao/IChatMessage.dao';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export class ChatMessageMapper {
  static editToDomain(edit: ChatMessageEditSelect): ChatMessageEdit {
    return new ChatMessageEdit(
      new ChatMessageEditId(edit.id),
      new ChatMessageId(edit.message_id),
      new ChatMessageBody(edit.previous_body),
      new UserId(edit.edited_by),
      edit.created_at,
      edit.updated_at
    );
  }

  static editToPersistence(edit: ChatMessageEdit): ChatMessageEditSelect {
    return {
      id: edit.id.value,
      message_id: edit.messageId.value,
      previous_body: edit.previousBody.value,
      edited_by: edit.editedBy.value,
      created_at: edit.createdAt,
      updated_at: edit.updatedAt
    };
  }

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
