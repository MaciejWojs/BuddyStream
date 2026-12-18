import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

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
    private readonly userRepository: IUserRepository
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

    const now = new Date();
    const block = new ChatBlock(channelId, userId, actorId, duration.since(now), now);
    await this.chatBlockRepository.save(block);
    return block;
  }
}
