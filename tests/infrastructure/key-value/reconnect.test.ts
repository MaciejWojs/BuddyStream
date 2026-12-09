import { describe, expect, it } from 'bun:test';

import { connectWithRetries, reconnectDelay } from '@/infrastructure/key-value/reconnect';

describe('connectWithRetries', () => {
  it('waits between failed attempts and then connects', async () => {
    const waits: number[] = [];
    let tries = 0;

    await connectWithRetries(
      async () => {
        tries += 1;
        if (tries < 3) {
          throw new Error('down');
        }
      },
      {
        attempts: 3,
        delay: reconnectDelay,
        sleep: async (milliseconds) => {
          waits.push(milliseconds);
        }
      }
    );

    expect(tries).toBe(3);
    expect(waits).toEqual([100, 200]);
  });

  it('stops after the last failed attempt', async () => {
    let tries = 0;

    await expect(
      connectWithRetries(
        async () => {
          tries += 1;
          throw new Error('down');
        },
        {
          attempts: 2,
          delay: () => 0,
          sleep: async () => {}
        }
      )
    ).rejects.toThrow('down');
    expect(tries).toBe(2);
  });
});
