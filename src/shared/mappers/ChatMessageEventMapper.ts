import { ChatMessageEvent } from '@/modules/chat/domain/entities/ChatMessageEvent';
import { ChatMessageEventInsert } from '@/modules/chat/infrastructure/dao/IChatMessage.dao';

export class ChatMessageEventMapper {
  static toPersistence(event: ChatMessageEvent): ChatMessageEventInsert {
    return {
      id: event.id.value,
      message_id: event.messageId.value,
      actor_id: event.actorId.value,
      payload: { type: event.type },
      created_at: event.createdAt
    };
  }
}
