import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageEdit } from '../entities/ChatMessageEdit';
import { ChatMessageEditId } from '../value-objects/ChatMessageEditId';
import { ChatMessageId } from '../value-objects/ChatMessageId';

export interface IChatMessageRepository {
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  findEditById(id: ChatMessageEditId): Promise<ChatMessageEdit | null>;
  save(message: ChatMessage): Promise<void>;
  saveEdit(message: ChatMessage, edit: ChatMessageEdit): Promise<void>;
}
