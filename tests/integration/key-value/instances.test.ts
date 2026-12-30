import { describe, expect, it } from 'bun:test';

import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { chatAdmission } from '@/modules/chat/api/chatAdmission';

import { startValkey, waitUntil } from './valkey';

describe('Two instances of the backend', () => {
  const valkey = startValkey();

  it('count the messages of a user together', async () => {
    const now = () => 1_000;
    const [first, second] = [chatAdmission(valkey.connect(), now), chatAdmission(valkey.connect(), now)];
    const allowed: boolean[] = [];

    for (const instance of [first, second, first, second, first, second]) {
      allowed.push(await instance.allow('send', 'ada'));
    }

    expect(allowed).toEqual([true, true, true, true, true, false]);
    expect(await second.allow('send', 'bob')).toBe(true);
  });

  it('both learn once about an event that concerns them all', async () => {
    const type = 'auth.session.ended';
    const event = { sessionId: new RefreshTokenId() };
    const received: unknown[] = [];
    const join = async (name: string) => {
      const events = new DomainEvents();
      events.on(type, () => void received.push(`${name} alone`));
      events.onEveryInstance(type, (payload) => void received.push([name, payload]));
      await events.join(valkey.connect(), name);
      return events;
    };
    const first = await join('first');
    await join('second');

    await first.publish(type, event);
    await waitUntil(() => received.length >= 3);
    // Time for a repeated one.
    await Bun.sleep(100);

    expect(received).toEqual(['first alone', ['first', event], ['second', event]]);
  });
});
