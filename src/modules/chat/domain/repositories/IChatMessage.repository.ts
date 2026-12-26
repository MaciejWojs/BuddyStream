import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageEdit } from '../entities/ChatMessageEdit';
import { ChatMessageEvent } from '../entities/ChatMessageEvent';
import { ChatMessageId } from '../value-objects/ChatMessageId';

/** Without an edit or an event nothing is saved. */
export type ChatMessageChange = { edit?: ChatMessageEdit; event?: ChatMessageEvent; message: ChatMessage };

export interface IChatMessageRepository {
  /** `false` when a message with this id is already saved. */
  add(message: ChatMessage): Promise<boolean>;
  /** `decide` sees the message as it is now, locked until the result is saved, so checks that depend on it belong there. */
  change<Change extends ChatMessageChange>(
    id: ChatMessageId,
    decide: (message: ChatMessage, deletedBy: UserId | null) => Change
  ): Promise<Change>;
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  findRecentByStream(streamId: StreamId, limit: number): Promise<ChatMessage[]>;
  /** The latest deleted messages, without those that their authors deleted themselves. */
  findRemovedByOthers(streamId: StreamId, limit: number): Promise<{ deletedBy: UserId; message: ChatMessage }[]>;
}
