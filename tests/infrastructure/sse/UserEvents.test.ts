import { describe, expect, it, spyOn } from 'bun:test';

import { KeyValueClientTest } from '@/infrastructure/key-value/KeyValueClientTest';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { UserEvents, userEventsChannel } from '@/infrastructure/sse/UserEvents';
import { type UserEvent } from '@/shared/events/UserEvent';

const event: UserEvent = {
  data: {
    owner: { avatar_key: null, avatar_placeholder: null, id: Bun.randomUUIDv7(), username: 'ada' },
    startedAt: '2026-12-18T12:00:00.000Z',
    streamId: Bun.randomUUIDv7(),
    title: 'Wieczór'
  },
  id: Bun.randomUUIDv7(),
  type: 'stream_started'
};

function inbox(events: UserEvents, userId: string) {
  const received: UserEvent[] = [];
  return { received, unsubscribe: events.subscribe(userId, (next) => received.push(next)) };
}

describe('UserEvents', () => {
  it('reaches every connection of the recipients and nobody else', () => {
    const events = new UserEvents();
    const [phone, laptop, other] = [inbox(events, 'ada'), inbox(events, 'ada'), inbox(events, 'bob')];

    events.send(['ada'], event);

    expect(phone.received).toEqual([event]);
    expect(laptop.received).toEqual([event]);
    expect(other.received).toEqual([]);
  });

  it('stops after unsubscribing, without touching a newer connection', () => {
    const events = new UserEvents();
    const old = inbox(events, 'ada');
    old.unsubscribe();
    const current = inbox(events, 'ada');
    old.unsubscribe();

    events.send(['ada'], event);

    expect(old.received).toEqual([]);
    expect(current.received).toEqual([event]);
  });

  it('closes the open connections only', () => {
    const events = new UserEvents();
    const closed: string[] = [];
    events.subscribe(
      'ada',
      () => {},
      () => closed.push('open')
    );
    events.subscribe(
      'ada',
      () => {},
      () => closed.push('left')
    )();

    events.close();

    expect(closed).toEqual(['open']);
  });

  it('crosses instances through the store, once on each', async () => {
    const client = KeyValueClientTest.create();
    const store = () => new KeyValueStore(client.duplicate(), client.duplicate());
    const [first, second] = [new UserEvents(), new UserEvents()];
    await first.join(store(), 'one');
    await second.join(store(), 'two');
    const [here, there] = [inbox(first, 'ada'), inbox(second, 'ada')];

    first.send(['ada'], event);
    await Bun.sleep(0);

    expect(here.received).toEqual([event]);
    expect(there.received).toEqual([event]);
  });

  it('survives rubbish on the channel', async () => {
    const client = KeyValueClientTest.create();
    const events = new UserEvents();
    await events.join(new KeyValueStore(client.duplicate(), client.duplicate()), 'one');
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    try {
      await client.publish(userEventsChannel, 'not json');
      expect(logged).toHaveBeenCalledTimes(1);
    } finally {
      logged.mockRestore();
    }
  });
});
