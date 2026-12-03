import { describe, expect, it } from 'bun:test';

import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';

describe('StreamStatus', () => {
  it('accepts ready, live, ended, and failed', () => {
    expect(new StreamStatus('ready').value).toBe('ready');
    expect(new StreamStatus('live').value).toBe('live');
    expect(new StreamStatus('ended').value).toBe('ended');
    expect(new StreamStatus('failed').value).toBe('failed');
  });

  it('treats ready and live as active', () => {
    expect(new StreamStatus('ready').isActive).toBe(true);
    expect(new StreamStatus('live').isActive).toBe(true);
    expect(new StreamStatus('ended').isActive).toBe(false);
    expect(new StreamStatus('failed').isActive).toBe(false);
  });

  it('rejects a status outside the list', () => {
    expect(() => new StreamStatus('paused')).toThrow(
      expect.objectContaining({ code: 'stream.status.invalid', message: 'Invalid stream status' })
    );
    expect(() => new StreamStatus('LIVE')).toThrow(
      expect.objectContaining({ code: 'stream.status.invalid', message: 'Invalid stream status' })
    );
  });
});
