import { describe, expect, it } from 'bun:test';

import { memoryHashStore } from '@/infrastructure/key-value/HashStore';
import { ViewerCountRepository } from '@/modules/statistics/infrastructure/repository/ViewerCount.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

const MINUTE = 60_000;

describe('ViewerCountRepository', () => {
  it('adds up the instances and forgets one that has stopped reporting', async () => {
    let now = 0;
    const viewers = new ViewerCountRepository(memoryHashStore(), () => now);
    const streamId = new StreamId();
    await viewers.report(streamId, 'a', 3);
    await viewers.report(streamId, 'b', 2);
    expect(await viewers.count(streamId)).toBe(5);
    expect(await viewers.count(new StreamId())).toBe(0);

    now = MINUTE;
    await viewers.report(streamId, 'a', 4);
    expect(await viewers.count(streamId)).toBe(4);
    expect(await viewers.findByMinute(streamId)).toEqual(
      new Map([
        [0, 5],
        [MINUTE, 4]
      ])
    );
  });
});
