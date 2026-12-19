import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatBlock } from '../../domain/entities/ChatBlock';
import { ChatError } from '../../domain/errors/ChatErrors';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { ChatBlockDuration } from '../../domain/value-objects/ChatBlockDuration';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** Blocking somebody again replaces the previous block, so it can be made longer or shorter. */
export class BlockChatUser {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(
    channelId: ChannelId,
    userId: UserId,
    duration: ChatBlockDuration,
    actorId: UserId
  ): Promise<ChatBlock> {
    const ownerId = await this.access.channelOwner(channelId);
    await this.access.authorize(actorId, ownerId, 'chat.block');
    if (!(await this.userRepository.findById(userId))) {
      throw new ChatError('chat.user.not_found');
    }

    // Moderators cannot block each other, only the owner of the channel can block a moderator.
    const isModerator = await this.access.allows(userId, ownerId, 'chat.block');
    if (userId.value === ownerId.value || (isModerator && actorId.value !== ownerId.value)) {
      throw new ChatError('chat.block.protected');
    }

    // Read before the change is stored, so that a failure here leaves nothing half done.
    const streamId = await this.access.liveStreamId(channelId);
    const now = new Date();
    const block = new ChatBlock(channelId, userId, actorId, duration.since(now), now);
    await this.chatBlockRepository.save(block);
    if (streamId) {
      await this.events.publish('chat.block.placed', { block, streamId });
    }
    return block;
  }
}
