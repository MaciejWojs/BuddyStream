import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IAlertQueue } from '../domain/repositories/IAlertQueue';

export class FindAlertQueue {
  constructor(private readonly alertQueue: IAlertQueue) {}

  execute(streamerId: UserId) {
    return this.alertQueue.find(streamerId);
  }
}
