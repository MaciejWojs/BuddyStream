import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageId } from '../value-objects/ChatMessageId';

export interface IChatMessageRepository {
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  save(message: ChatMessage): Promise<void>;
}
