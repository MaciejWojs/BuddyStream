import { describe, expect, it } from 'bun:test';

import { instanceChannel, InstanceDirectory } from '@/infrastructure/instances/InstanceDirectory';
import { KeyValueClientTest } from '@/infrastructure/key-value/KeyValueClientTest';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';

function directory(root: KeyValueClientTest, id: string) {
  const subscriptions = root.duplicate();
  return {
    directory: new InstanceDirectory(new KeyValueStore(root.duplicate(), subscriptions), id),
    subscriptions
  };
}

describe('InstanceDirectory', () => {
  it('adds both backends when the second one says hello', async () => {
    const root = KeyValueClientTest.create();
    const first = directory(root, 'backend-a');
    const second = directory(root, 'backend-b');

    await first.directory.join();
    await second.directory.join();

    expect(first.directory.list()).toEqual(['backend-a', 'backend-b']);
    expect(second.directory.list()).toEqual(['backend-a', 'backend-b']);
  });

  it('removes a backend that says bye', async () => {
    const root = KeyValueClientTest.create();
    const first = directory(root, 'backend-a');
    const second = directory(root, 'backend-b');
    await first.directory.join();
    await second.directory.join();

    await second.directory.leave();

    expect(first.directory.list()).toEqual(['backend-a']);
    expect(second.directory.list()).toEqual([]);
  });

  it('says hello again after the subscription connection returns', async () => {
    const root = KeyValueClientTest.create();
    const seen: string[] = [];
    await root.duplicate().subscribe(instanceChannel, (message) => {
      seen.push(message);
    });
    const first = directory(root, 'backend-a');
    const second = directory(root, 'backend-b');
    await first.directory.join();
    await second.directory.join();
    seen.length = 0;

    second.subscriptions.disconnect();
    await second.subscriptions.connect();

    expect(seen).toContain(JSON.stringify({ id: 'backend-b', kind: 'hello' }));
    expect(first.directory.list()).toEqual(['backend-a', 'backend-b']);
    expect(second.directory.list()).toEqual(['backend-a', 'backend-b']);
  });
});
