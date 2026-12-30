import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IAlertQueue } from '../domain/repositories/IAlertQueue';
import { PlayNextAlert } from './PlayNextAlert';

/** Leaves the alert that is being shown. */
export class ClearAlertQueue {
  constructor(
    private readonly alertQueue: IAlertQueue,
    private readonly playNextAlert: PlayNextAlert
  ) {}

  async execute(streamerId: UserId) {
    await this.alertQueue.clear(streamerId);
    await this.playNextAlert.execute(streamerId);
  }
}
