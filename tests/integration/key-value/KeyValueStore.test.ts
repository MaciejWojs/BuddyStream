import { describe, expect, it } from 'bun:test';

import { startValkey, waitUntil } from './valkey';

const RESTART_TIMEOUT_MS = 30_000;

describe('KeyValueStore', () => {
  const valkey = startValkey(16_379);

  it('lets only one instance save a key, until the key expires', async () => {
    const [first, second] = [valkey.connect(), valkey.connect()];

    expect(await first.setIfAbsent('key', 'first', 1)).toBe(true);
    expect(await second.setIfAbsent('key', 'second', 1)).toBe(false);
    expect(await second.get('key')).toBe('first');

    // Not a fixed time: the clock of Docker may differ.
    await waitUntil(async () => (await first.get('key')) === null);
    expect(await second.setIfAbsent('key', 'second', 1)).toBe(true);
  });

  it('shares the fields of a hash', async () => {
    const [first, second] = [valkey.connect(), valkey.connect()];

    await first.setField('hash', 'ada', '1');
    await second.setField('hash', 'bob', '2');
    await first.deleteField('hash', 'ada');

    expect(await first.getFields('hash')).toEqual({ bob: '2' });
    expect(await first.getFields('missing')).toEqual({});
  });

  it(
    'delivers a message once to each listener, also after the server restarts',
    async () => {
      const [publisher, subscriber] = [valkey.connect(), valkey.connect()];
      const received: string[] = [];
      await subscriber.subscribe('room', (message) => received.push(`first ${message}`));
      await subscriber.subscribe('room', (message) => received.push(`second ${message}`));

      for (const message of ['1', '2']) {
        await valkey.restart();
        while (!received.includes(`second back ${message}`)) {
          await publisher.publish('room', `back ${message}`);
          await Bun.sleep(50);
        }

        await publisher.publish('room', message);
        await waitUntil(() => received.includes(`second ${message}`));
        // Time for a repeated one.
        await Bun.sleep(100);
        expect(received.filter((text) => text.endsWith(` ${message}`) && !text.includes('back'))).toEqual([
          `first ${message}`,
          `second ${message}`
        ]);
      }
    },
    RESTART_TIMEOUT_MS
  );
});
