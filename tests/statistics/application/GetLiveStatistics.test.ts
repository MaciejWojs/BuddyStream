import { afterEach, beforeEach, describe, expect, it, setSystemTime } from 'bun:test';

import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';

import { liveMessage } from '../../chat/application/fixtures';

const at = (time: string) => setSystemTime(new Date(`2026-01-01T${time}.000Z`));

// `liveMessage` starts the stream at midnight.
beforeEach(() => at('00:00:10'));
afterEach(() => setSystemTime());

describe('GetLiveStatistics', () => {
  it('counts viewers and messages, without the deleted ones and without the owner among the chatters', async () => {
    const { author, owner, removeChatMessage, repositories, sendChatMessage, stream, useCases } = await liveMessage();
    const send = (userId: typeof owner.userId) =>
      sendChatMessage.execute(userId, stream.id, new ChatMessageBody('Hej'));
    at('00:02:05');
    await send(author.userId);
    await send(owner.userId);
    const deleted = await send(owner.userId);
    await removeChatMessage.execute(deleted.id, owner.userId);
    await repositories.viewerCountRepository().report(stream.id, 'a', 7);
    at('00:02:10');

    const statistics = await useCases.statistics.getLiveStatistics().execute(owner.userId);

    expect(statistics).toMatchObject({ chatters: 1, viewers: 7 });
    expect(statistics?.messagesPerMinute).toBeCloseTo(3 / (130 / 60));
    expect(statistics?.history).toEqual([
      { messages: 1, minute: new Date('2026-01-01T00:00:00.000Z'), viewers: 0 },
      { messages: 0, minute: new Date('2026-01-01T00:01:00.000Z'), viewers: 0 },
      { messages: 2, minute: new Date('2026-01-01T00:02:00.000Z'), viewers: 7 }
    ]);
    expect(statistics?.topChatters.map(({ messages, user }) => [user.username, messages])).toEqual([['bob', 2]]);
  });

  it('keeps the last hour of the history', async () => {
    const { owner, useCases } = await liveMessage();
    at('03:00:00');

    const statistics = await useCases.statistics.getLiveStatistics().execute(owner.userId);

    expect(statistics?.history).toHaveLength(60);
    expect(statistics?.history.at(-1)?.minute).toEqual(new Date('2026-01-01T03:00:00.000Z'));
    expect(statistics?.messagesPerMinute).toBeCloseTo(1 / 180);
  });

  it('gives nothing after the end and to somebody without a stream', async () => {
    const { author, owner, stream, streams, useCases } = await liveMessage();
    const query = useCases.statistics.getLiveStatistics();
    expect(await query.execute(author.userId)).toBeNull();

    await streams.change(stream.id, (current) => current.markEnded(new Date()));
    expect(await query.execute(owner.userId)).toBeNull();
  });
});
