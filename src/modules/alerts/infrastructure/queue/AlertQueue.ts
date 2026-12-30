import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type HashStore } from '@/infrastructure/key-value/HashStore';
import { type ExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../../domain/AlertKind';
import { QueuedAlert, queuedAlertSchema } from '../../domain/QueuedAlert';
import { IAlertQueue } from '../../domain/repositories/IAlertQueue';

const { queued_seconds: QUEUED_SECONDS, throttle_seconds: THROTTLE_SECONDS } = APP_CONFIG.domain.limits.alerts;

const waitingSchema = z.compile(z.object({ alert: queuedAlertSchema, expiresAt: z.number() }));

const queueKey = (streamerId: UserId) => `alerts:queue:${streamerId.value}`;
/** Exists for as long as the alert is shown, so its expiration lets the next one in. */
const playingKey = (streamerId: UserId) => `alerts:playing:${streamerId.value}`;

export class AlertQueue implements IAlertQueue {
  constructor(private readonly store: ExpiringStore & HashStore) {}

  async add(streamerId: UserId, alert: QueuedAlert) {
    const key = queueKey(streamerId);
    const expiresAt = Date.now() + QUEUED_SECONDS * 1000;
    await this.store.setField(key, alert.id, JSON.stringify({ alert, expiresAt }));
    await this.store.expire(key, QUEUED_SECONDS);
  }

  async clear(streamerId: UserId) {
    const waiting = await this.waiting(streamerId);
    await Promise.all(waiting.map(({ id }) => this.remove(streamerId, id)));
  }

  async end(streamerId: UserId, alertId: string) {
    const playing = await this.playing(streamerId);
    if (playing?.id !== alertId) {
      return false;
    }
    await this.store.delete(playingKey(streamerId));
    return true;
  }

  async find(streamerId: UserId) {
    const [playing, waiting] = await Promise.all([this.playing(streamerId), this.waiting(streamerId)]);
    // It is in both places for a moment.
    return { playing, waiting: waiting.filter(({ id }) => id !== playing?.id) };
  }

  letIn(streamerId: UserId, kind: AlertKind) {
    return this.store.setIfAbsent(`alerts:throttle:${kind}:${streamerId.value}`, '1', THROTTLE_SECONDS);
  }

  async remove(streamerId: UserId, alertId: string) {
    await this.store.deleteField(queueKey(streamerId), alertId);
  }

  async startNext(streamerId: UserId) {
    for (const alert of await this.waiting(streamerId)) {
      if (!(await this.store.setIfAbsent(playingKey(streamerId), JSON.stringify(alert), alert.seconds))) {
        return null;
      }
      if (await this.store.deleteField(queueKey(streamerId), alert.id)) {
        return alert;
      }
      // Removed in the meantime, or already shown by another instance.
      await this.store.delete(playingKey(streamerId));
    }
    return null;
  }

  private async playing(streamerId: UserId) {
    const playing = await this.store.get(playingKey(streamerId));
    return playing ? queuedAlertSchema.parse(JSON.parse(playing)) : null;
  }

  private async waiting(streamerId: UserId) {
    const fields = await this.store.getFields(queueKey(streamerId));
    const waiting: QueuedAlert[] = [];
    for (const id of Object.keys(fields).toSorted()) {
      const { alert, expiresAt } = waitingSchema.parse(JSON.parse(fields[id]!));
      if (expiresAt > Date.now()) {
        waiting.push(alert);
      } else {
        await this.remove(streamerId, id);
      }
    }
    return waiting;
  }
}
