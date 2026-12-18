import { describe, expect, it } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { ChatError } from '@/modules/chat/domain/errors/ChatErrors';
import { ChatBlockDuration } from '@/modules/chat/domain/value-objects/ChatBlockDuration';

const { max_block_seconds: MAX, min_block_seconds: MIN } = APP_CONFIG.domain.limits.chat;

describe('ChatBlockDuration', () => {
  it('accepts whole seconds from the shortest to the longest block', () => {
    expect(new ChatBlockDuration(MIN).seconds).toBe(MIN);
    expect(new ChatBlockDuration(MAX).seconds).toBe(MAX);
  });

  it.each([MIN - 1, MAX + 1, 60.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %p', (seconds) => {
    expect(() => new ChatBlockDuration(seconds)).toThrow(ChatError);
  });

  it('ends the given number of seconds after the start', () => {
    const start = new Date('2026-12-19T12:00:00.000Z');

    expect(new ChatBlockDuration(90).since(start)).toEqual(new Date('2026-12-19T12:01:30.000Z'));
  });
});
