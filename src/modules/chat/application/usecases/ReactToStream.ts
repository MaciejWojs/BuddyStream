import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { type ChatReaction, IChatReactionRepository } from '../../domain/repositories/IChatReaction.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

export class ReactToStream {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatReactionRepository: IChatReactionRepository,
    private readonly events: IDomainEvents
  ) {}

  /** `null` takes the reaction back. */
  async execute(userId: UserId, streamId: StreamId, reaction: ChatReaction | null) {
    await this.access.liveStream(streamId);
    await this.chatReactionRepository.save(streamId, userId, reaction);
    const summary = await this.chatReactionRepository.summarize(streamId, userId);
    await this.events.publish('chat.reactions.changed', {
      dislikes: summary.dislikes,
      likes: summary.likes,
      streamId
    });
    return summary;
  }
}
