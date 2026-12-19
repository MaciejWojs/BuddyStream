import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageEdit } from '../entities/ChatMessageEdit';
import { ChatMessageEvent } from '../entities/ChatMessageEvent';
import { ChatMessageId } from '../value-objects/ChatMessageId';

/** The message after the change and what to log about it. Without an entry to log nothing is saved. */
export type ChatMessageChange = { edit?: ChatMessageEdit; event?: ChatMessageEvent; message: ChatMessage };

export interface IChatMessageRepository {
  add(message: ChatMessage): Promise<void>;
  /**
   * Changes a message and logs it as one step. `decide` gets the message as it is now and nobody else can change it
   * until the result is saved, so it has to repeat the checks that depend on what others may have changed. It also gets
   * who deleted the message last, if it is deleted.
   */
  change<Change extends ChatMessageChange>(
    id: ChatMessageId,
    decide: (message: ChatMessage, deletedBy: UserId | null) => Change
  ): Promise<Change>;
  findById(id: ChatMessageId): Promise<ChatMessage | null>;
  findRecentByStream(streamId: StreamId, limit: number): Promise<ChatMessage[]>;
  /** The latest deleted messages, without those that their authors deleted themselves. */
  findRemovedByOthers(streamId: StreamId, limit: number): Promise<{ deletedBy: UserId; message: ChatMessage }[]>;
}
