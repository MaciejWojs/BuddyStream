import { afterEach, expect, it, setSystemTime } from 'bun:test';

import { playAlerts } from '@/modules/alerts/api/playAlerts';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { queuedAlert } from '../queuedAlert';

afterEach(() => {
  setSystemTime();
});

it('plays the next alert also when the clock was set back in the meantime', async () => {
  const start = Date.now();
  setSystemTime(new Date(start));
  const { events, repositories, useCases } = appTest();
  const queue = repositories.alertQueue();
  const playNext = useCases.alerts.playNextAlert();
  playAlerts(events, playNext);
  const raised: string[] = [];
  events.on('alert.raised', ({ alert }) => {
    raised.push(alert.id);
  });
  const streamerId = new UserId();
  const [first, second] = [queuedAlert({ seconds: 0.1 }), queuedAlert()];
  await queue.add(streamerId, first);
  await queue.add(streamerId, second);
  await playNext.execute(streamerId);

  setSystemTime(new Date(start - 60_000));
  await Bun.sleep(700);
  expect(raised).toEqual([first.id]);
  setSystemTime(new Date(start + 1000));
  await Bun.sleep(600);
  expect(raised).toEqual([first.id, second.id]);
});
