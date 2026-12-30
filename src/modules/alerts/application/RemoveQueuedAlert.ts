import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IAlertQueue } from '../domain/repositories/IAlertQueue';
import { PlayNextAlert } from './PlayNextAlert';

export class RemoveQueuedAlert {
  constructor(
    private readonly alertQueue: IAlertQueue,
    private readonly playNextAlert: PlayNextAlert,
    private readonly events: IDomainEvents
  ) {}

  /** Skips the alert when it is being shown. With its id, so that a second click does not skip the next one. */
  async execute(streamerId: UserId, alertId: string) {
    if (await this.alertQueue.end(streamerId, alertId)) {
      await this.events.publish('alert.skipped', { streamerId });
    } else {
      await this.alertQueue.remove(streamerId, alertId);
    }
    await this.playNextAlert.execute(streamerId);
  }
}
