import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export class ChatBlock {
  constructor(
    readonly channelId: ChannelId,
    readonly userId: UserId,
    readonly blockedBy: UserId,
    readonly expiresAt: Date,
    readonly createdAt: Date
  ) {}
}
