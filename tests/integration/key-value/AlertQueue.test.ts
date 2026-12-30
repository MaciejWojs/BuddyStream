import { expect, it } from 'bun:test';

import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { playAlerts } from '@/modules/alerts/api/playAlerts';
import { PlayNextAlert } from '@/modules/alerts/application/PlayNextAlert';
import { AlertQueue } from '@/modules/alerts/infrastructure/queue/AlertQueue';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { queuedAlert } from '../../alerts/queuedAlert';
import { connect, waitUntil } from './valkey';

it('plays every alert once and in order, although two instances conduct the queue', async () => {
  const streamerId = new UserId();
  const played: string[] = [];
  const instances = await Promise.all(
    [connect(), connect()].map(async (store) => {
      const events = new DomainEvents();
      await events.join(store, crypto.randomUUID());
      const queue = new AlertQueue(store);
      const playNext = new PlayNextAlert(queue, events);
      playAlerts(events, playNext);
      events.on('alert.raised', ({ alert }) => {
        played.push(alert.id);
      });
      return { playNext, queue };
    })
  );
  const alerts = Array.from({ length: 4 }, () => queuedAlert({ seconds: 1 }));
  await Promise.all(alerts.map((alert, index) => instances[index % 2]!.queue.add(streamerId, alert)));
  await Promise.all(instances.map(({ playNext }) => playNext.execute(streamerId)));
  expect(played).toHaveLength(1);

  await waitUntil(() => played.length === alerts.length);
  expect(played).toEqual(alerts.map(({ id }) => id));
  expect((await instances[0]!.queue.find(streamerId)).waiting).toEqual([]);
}, 15_000);
