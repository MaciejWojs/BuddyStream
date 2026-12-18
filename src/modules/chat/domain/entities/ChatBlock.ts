import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

/** Keeps a user from writing on one channel until `expiresAt`. They can still read. */
export class ChatBlock {
  constructor(
    readonly channelId: ChannelId,
    readonly userId: UserId,
    readonly blockedBy: UserId,
    readonly expiresAt: Date,
    readonly createdAt: Date
  ) {}
}
