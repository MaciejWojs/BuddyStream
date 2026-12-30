import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IAlertQueue } from '../domain/repositories/IAlertQueue';

export class PlayNextAlert {
  constructor(
    private readonly alertQueue: IAlertQueue,
    private readonly events: IDomainEvents
  ) {}

  /**
   * Starts nothing while an alert is being shown. Call it after each change of the queue: it also tells the streamer.
   * Returns the alert that is being shown.
   */
  async execute(streamerId: UserId) {
    const alert = await this.alertQueue.startNext(streamerId);
    if (alert) {
      await this.events.publish('alert.raised', { alert, streamerId });
    }
    const queue = await this.alertQueue.find(streamerId);
    await this.events.publish('alert.queue.changed', { ...queue, streamerId });
    return queue.playing;
  }
}
