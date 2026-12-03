import { ChatMessageEdit } from '../entities/ChatMessageEdit';
import { ChatMessageEditId } from '../value-objects/ChatMessageEditId';

export interface IChatMessageEditRepository {
  findById(id: ChatMessageEditId): Promise<ChatMessageEdit | null>;
  save(edit: ChatMessageEdit): Promise<void>;
}
