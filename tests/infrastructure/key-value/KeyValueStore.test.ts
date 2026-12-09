import { describe, expect, it } from 'bun:test';

import { KeyValueClientTest } from '@/infrastructure/key-value/KeyValueClientTest';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';

function store(now: () => number = () => 0) {
  const commands = KeyValueClientTest.create(now);
  return new KeyValueStore(commands, commands.duplicate());
}

describe('KeyValueStore', () => {
  it('reads a value stored with and without a TTL', async () => {
    let now = 1_000;
    const client = store(() => now);

    await client.set('session', 'key');
    await client.set('idempotency', 'once', 10);

    expect(await client.get('session')).toBe('key');
    expect(await client.get('idempotency')).toBe('once');

    now = 11_000;
    expect(await client.get('session')).toBe('key');
    expect(await client.get('idempotency')).toBeNull();
  });

  it('stores a missing key once', async () => {
    const client = store();

    expect(await client.setIfAbsent('idempotency', 'once', 30)).toBe(true);
    expect(await client.setIfAbsent('idempotency', 'again', 30)).toBe(false);
    expect(await client.get('idempotency')).toBe('once');
  });

  it('rejects a TTL that is not a positive whole number of seconds', async () => {
    const client = store();

    await expect(client.set('session', 'key', 0)).rejects.toThrow('TTL must be a positive whole number of seconds');
    await expect(client.setIfAbsent('idempotency', 'once', 1.5)).rejects.toThrow(
      'TTL must be a positive whole number of seconds'
    );
    await expect(client.expire('session', 0)).rejects.toThrow('TTL must be a positive whole number of seconds');
  });

  it('deletes one key', async () => {
    const client = store();
    await client.set('session', 'key');

    await client.delete('session');
    await client.delete('session');

    expect(await client.get('session')).toBeNull();
  });

  it('counts up and down from a missing key', async () => {
    const client = store();

    expect(await client.increment('viewers')).toBe(1);
    expect(await client.increment('viewers')).toBe(2);
    expect(await client.decrement('viewers')).toBe(1);
  });

  it('expires a counted key', async () => {
    let now = 1_000;
    const client = store(() => now);
    await client.increment('viewers');
    await client.expire('viewers', 2);

    expect(await client.get('viewers')).toBe('1');
    now = 3_000;
    expect(await client.get('viewers')).toBeNull();
  });

  it('publishes to the subscription connection', async () => {
    const client = store();
    const messages: string[] = [];
    await client.subscribe('stream:1', (message) => {
      messages.push(message);
    });

    await client.publish('stream:1', 'hello');
    await client.unsubscribe('stream:1');
    await client.publish('stream:1', 'after');

    expect(messages).toEqual(['hello']);
  });

  it('drops subscriptions when the connections close', async () => {
    const client = store();
    const messages: string[] = [];
    await client.subscribe('stream:1', (message) => {
      messages.push(message);
    });

    client.close();
    await client.publish('stream:1', 'hello');

    expect(messages).toEqual([]);
  });
});
