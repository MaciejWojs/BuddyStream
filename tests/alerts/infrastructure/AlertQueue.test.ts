import { afterEach, expect, it, setSystemTime } from 'bun:test';

import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { queuedAlert } from '../queuedAlert';

const later = (seconds: number) => setSystemTime(new Date(Date.now() + seconds * 1000));

afterEach(() => {
  setSystemTime();
});

it('starts the next alert when the time of the current one is over', async () => {
  const queue = appTest().repositories.alertQueue();
  const streamerId = new UserId();
  const [first, second] = [queuedAlert(), queuedAlert()];
  await queue.add(streamerId, second);
  await queue.add(streamerId, first);

  expect(await queue.startNext(streamerId)).toEqual(first);
  expect(await queue.startNext(streamerId)).toBeNull();
  expect(await queue.find(streamerId)).toEqual({ playing: first, waiting: [second] });

  later(first.seconds + 1);
  expect(await queue.startNext(streamerId)).toEqual(second);
});

it('drops an alert that has waited for two minutes', async () => {
  const queue = appTest().repositories.alertQueue();
  const streamerId = new UserId();
  await queue.add(streamerId, queuedAlert());
  later(60);
  const fresh = queuedAlert();
  await queue.add(streamerId, fresh);
  later(61);

  expect((await queue.find(streamerId)).waiting).toEqual([fresh]);
  expect(await queue.startNext(streamerId)).toEqual(fresh);
});

it('lets in one alert of a kind in 30 seconds', async () => {
  const queue = appTest().repositories.alertQueue();
  const streamerId = new UserId();
  expect(await queue.letIn(streamerId, 'follow')).toBe(true);
  expect(await queue.letIn(streamerId, 'follow')).toBe(false);
  expect(await queue.letIn(streamerId, 'ban')).toBe(true);
  expect(await queue.letIn(new UserId(), 'follow')).toBe(true);
  later(31);
  expect(await queue.letIn(streamerId, 'follow')).toBe(true);
});
