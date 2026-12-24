import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export const chatReactions = ['like', 'dislike'] as const;

export type ChatReaction = (typeof chatReactions)[number];

export type ChatReactionSummary = { dislikes: number; likes: number; own: ChatReaction | null };

/** A user has at most one reaction to a stream. Reactions are kept only around the time of the stream. */
export interface IChatReactionRepository {
  save(streamId: StreamId, userId: UserId, reaction: ChatReaction | null): Promise<void>;
  summarize(streamId: StreamId, userId: UserId): Promise<ChatReactionSummary>;
}
