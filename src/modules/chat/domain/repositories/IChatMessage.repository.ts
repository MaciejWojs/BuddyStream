import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageEvent } from '../entities/ChatMessageEvent';
import { ChatMessageId } from '../value-objects/ChatMessageId';

export interface IChatMessageRepository {
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  findRecentByStream(streamId: StreamId, limit: number): Promise<ChatMessage[]>;
  /** Saves the message together with the entry in the moderation log. */
  moderate(message: ChatMessage, event: ChatMessageEvent): Promise<void>;
  save(message: ChatMessage): Promise<void>;
}
