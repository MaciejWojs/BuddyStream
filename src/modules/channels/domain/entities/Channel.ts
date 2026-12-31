import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChannelId } from '../value-objects/ChannelId';
import { IvsBinding } from '../value-objects/IvsBinding';
import { type Publishing } from '../value-objects/Publishing';

export class Channel {
  constructor(
    readonly id: ChannelId,
    readonly ownerId: UserId,
    readonly ivs: IvsBinding | null,
    readonly publishing: Publishing,
    readonly createdAt: Date,
    readonly updatedAt: Date | null
  ) {}

  /** Until the owner decides otherwise, they publish everything themselves. */
  static create(id: ChannelId, ownerId: UserId, ivs: IvsBinding | null) {
    return new Channel(id, ownerId, ivs, { recordings: false, streams: false }, new Date(), null);
  }

  changeIvs(ivs: IvsBinding) {
    return new Channel(this.id, this.ownerId, ivs, this.publishing, this.createdAt, new Date());
  }

  /** Leaves `updatedAt`, which tells the owner that the key is new. */
  changePublishing(publishing: Publishing) {
    return new Channel(this.id, this.ownerId, this.ivs, publishing, this.createdAt, this.updatedAt);
  }
}
