import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';
import { ChatAccessPolicy } from '../ChatAccessPolicy';

export class UnblockChatUser {
  constructor(
    private readonly access: ChatAccessPolicy,
    private readonly chatBlockRepository: IChatBlockRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(channelId: ChannelId, userId: UserId, actorId: UserId): Promise<{ changed: boolean }> {
    const ownerId = await this.access.channelOwner(channelId);
    await this.access.authorize(actorId, ownerId, 'chat.block');
    // Read before the change is stored, so that a failure here leaves nothing half done.
    const streamId = await this.access.liveStreamId(channelId);
    const changed = await this.chatBlockRepository.remove(channelId, userId);
    if (changed && streamId) {
      await this.events.publish('chat.block.lifted', { channelId, streamId, userId });
    }
    return { changed };
  }
}
