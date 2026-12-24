import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessageEdit } from '../../domain/entities/ChatMessageEdit';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';
import { ChatMessageEditId } from '../../domain/value-objects/ChatMessageEditId';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { ChatMessageEditSelect } from '../dao/IChatMessage.dao';

export class ChatMessageEditMapper {
  static toDomain(edit: ChatMessageEditSelect): ChatMessageEdit {
    return new ChatMessageEdit(
      new ChatMessageEditId(edit.id),
      new ChatMessageId(edit.message_id),
      new ChatMessageBody(edit.previous_body),
      new UserId(edit.edited_by),
      edit.created_at,
      edit.updated_at
    );
  }

  static toPersistence(edit: ChatMessageEdit): ChatMessageEditSelect {
    return {
      id: edit.id.value,
      message_id: edit.messageId.value,
      previous_body: edit.previousBody.value,
      edited_by: edit.editedBy.value,
      created_at: edit.createdAt,
      updated_at: edit.updatedAt
    };
  }
}
