import { describe, expect, it } from 'bun:test';

import { StreamStatus, streamStatuses } from '@/modules/streams/domain/value-objects/StreamStatus';

describe('StreamStatus', () => {
  it('has one object for every status of the list', () => {
    expect(StreamStatus.ALL.map((status) => status.value)).toEqual([...streamStatuses]);
    expect(StreamStatus.from('ready')).toBe(StreamStatus.READY);
    expect(StreamStatus.from('live')).toBe(StreamStatus.LIVE);
    expect(StreamStatus.from('ended')).toBe(StreamStatus.ENDED);
  });

  it('treats ready and live as active', () => {
    expect(StreamStatus.READY.isActive).toBe(true);
    expect(StreamStatus.LIVE.isActive).toBe(true);
    expect(StreamStatus.ENDED.isActive).toBe(false);
  });

  it.each(['failed', 'LIVE', ''])('rejects %p', (value) => {
    expect(() => StreamStatus.from(value)).toThrow(
      expect.objectContaining({ code: 'stream.status.invalid', message: 'Invalid stream status' })
    );
  });
});
