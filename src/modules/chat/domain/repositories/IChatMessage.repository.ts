import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageId } from '../value-objects/ChatMessageId';

export interface IChatMessageRepository {
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  findRecentByStream(streamId: StreamId, limit: number): Promise<ChatMessage[]>;
  save(message: ChatMessage): Promise<void>;
}
