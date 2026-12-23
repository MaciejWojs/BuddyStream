import { ChatMessageEvent } from '../../domain/entities/ChatMessageEvent';
import { ChatMessageEventInsert } from '../dao/IChatMessage.dao';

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
