import { describe, expect, it } from 'bun:test';

import { KeyValueClientTest } from '@/infrastructure/key-value/KeyValueClientTest';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { RoomBroadcast } from '@/infrastructure/ws/RoomBroadcast';

function broadcast(root: KeyValueClientTest, origin: string, seen: unknown[], ended: string[] = []) {
  return new RoomBroadcast(
    new KeyValueStore(root.duplicate(), root.duplicate()),
    origin,
    (room, event, data) => {
      seen.push({ data, event, room });
    },
    (sessionId) => {
      ended.push(sessionId);
    }
  );
}

describe('RoomBroadcast', () => {
  it('delivers a room event to the other backend and skips the sender', async () => {
    const root = KeyValueClientTest.create();
    const firstSeen: unknown[] = [];
    const secondSeen: unknown[] = [];
    const first = broadcast(root, 'backend-a', firstSeen);
    const second = broadcast(root, 'backend-b', secondSeen);
    await first.join();
    await second.join();

    await first.publish('stream:1', 'chat:message', { body: 'hi' });

    expect(firstSeen).toEqual([]);
    expect(secondSeen).toEqual([{ data: { body: 'hi' }, event: 'chat:message', room: 'stream:1' }]);
  });

  it('ends a session on the other backend and skips the sender', async () => {
    const root = KeyValueClientTest.create();
    const firstEnded: string[] = [];
    const secondEnded: string[] = [];
    const first = broadcast(root, 'backend-a', [], firstEnded);
    const second = broadcast(root, 'backend-b', [], secondEnded);
    await first.join();
    await second.join();

    await first.publishSessionEnd('01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911');

    expect(firstEnded).toEqual([]);
    expect(secondEnded).toEqual(['01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911']);
  });

  it('ignores a message that is not a room event', async () => {
    const root = KeyValueClientTest.create();
    const seen: unknown[] = [];
    const first = broadcast(root, 'backend-a', []);
    const second = broadcast(root, 'backend-b', seen);
    await first.join();
    await second.join();

    await root.duplicate().publish('backend:realtime', 'not-json');
    await root.duplicate().publish('backend:realtime', JSON.stringify({ id: 'backend-a', kind: 'hello' }));
    await root
      .duplicate()
      .publish(
        'backend:realtime',
        JSON.stringify({ data: { body: 'hi' }, event: 'chat:message', origin: 'backend-c', room: 'stream:1' })
      );

    expect(seen).toEqual([]);
  });
});
