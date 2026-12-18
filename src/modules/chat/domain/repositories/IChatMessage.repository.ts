import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageEvent } from '../entities/ChatMessageEvent';
import { ChatMessageId } from '../value-objects/ChatMessageId';

export interface IChatMessageRepository {
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  /** Who deleted the message last, or null if the log does not say. */
  findDeletedBy(id: ChatMessageId): Promise<UserId | null>;
  findRecentByStream(streamId: StreamId, limit: number): Promise<ChatMessage[]>;
  /** The latest deleted messages, without those that their authors deleted themselves. */
  findRemovedByOthers(streamId: StreamId, limit: number): Promise<{ deletedBy: UserId; message: ChatMessage }[]>;
  /** Saves the message together with the entry in the moderation log. */
  moderate(message: ChatMessage, event: ChatMessageEvent): Promise<void>;
  save(message: ChatMessage): Promise<void>;
}
