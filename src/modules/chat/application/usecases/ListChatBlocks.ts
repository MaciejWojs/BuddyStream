import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatBlock } from '../../domain/entities/ChatBlock';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

/** The blocks of a channel that have not expired, for those who may lift them. */
export class ListChatBlocks {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository
  ) {}

  async execute(channelId: ChannelId, actorId: UserId): Promise<ChatBlock[]> {
    const ownerId = await this.access.channelOwner(channelId);
    await this.access.authorize(actorId, ownerId, 'chat.block');
    return this.chatBlockRepository.findByChannel(channelId);
  }
}
