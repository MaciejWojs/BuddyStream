import { describe, expect, it } from 'bun:test';

import { UserEvents } from '@/infrastructure/sse/UserEvents';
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
    events.onClose('session', () => {
      closed.push('open');
    });
    events.onClose('session', () => {
      closed.push('ended');
    })();
    events.onClose('other', () => {
      closed.push('other');
    });

    events.closeSession('session');
    expect(closed).toEqual(['open']);

    events.close();
    expect(closed).toEqual(['open', 'open', 'other']);
  });
});
