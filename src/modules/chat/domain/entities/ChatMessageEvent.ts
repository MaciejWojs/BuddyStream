import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessageEventId } from '../value-objects/ChatMessageEventId';
import { ChatMessageId } from '../value-objects/ChatMessageId';

export type ChatMessageEventType = 'deleted' | 'restored';

export class ChatMessageEvent {
  constructor(
    readonly id: ChatMessageEventId,
    readonly messageId: ChatMessageId,
    readonly actorId: UserId,
    readonly type: ChatMessageEventType,
    readonly createdAt: Date
  ) {}
}
