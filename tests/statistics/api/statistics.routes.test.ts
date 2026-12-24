import { describe, expect, it } from 'bun:test';

import { userEvents } from '@/infrastructure/sse/UserEvents';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { liveMessage } from '../../chat/application/fixtures';

describe('GET /statistics/months', () => {
  it('gives the average length of the own streams', async () => {
    const { author, owner, stream, streams } = await liveMessage();
    await streams.change(stream.id, (current) => current.markEnded(new Date('2026-01-01T01:30:00.000Z')));
    const { accessToken, client, cookie } = openStreaming();
    const get = async (id: string) =>
      (await client.api.v1.statistics.months.$get(cookie(await accessToken(id)))).json() as Promise<unknown>;

    expect(await get(owner.userId.value)).toEqual([{ averageMs: 90 * 60_000, month: '2026-01', streams: 1 }]);
    expect(await get(author.userId.value)).toEqual([]);
    expect(await get(userId())).toEqual([]);
  });

  it('needs a session', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const forged = cookie(await accessToken(userId(), 'x'.repeat(32)));
    expect(statusCode(await client.api.v1.statistics.months.$get(forged))).toBe(401);
  });
});

describe('GET /statistics/live', () => {
  async function watch(id: string) {
    const { accessToken, client, cookie } = openStreaming();
    const response = await client.api.v1.statistics.live.$get(cookie(await accessToken(id)));
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    const [event, data] = (await reader.read()).value!.split('\n');
    expect(event).toBe('event: statistics');
    return { data: JSON.parse(data!.replace('data: ', '')), reader };
  }

  it('sends the statistics of the own live stream, until the instance stops', async () => {
    const { author, owner } = await liveMessage();
    const { data, reader } = await watch(owner.userId.value);
    expect(data).toMatchObject({
      chatters: 1,
      topChatters: [{ messages: 1, user: { avatar_key: null, id: author.userId.value, username: 'bob' } }],
      viewers: 0
    });

    userEvents.close();
    expect((await reader.read()).done).toBe(true);
  });

  it('sends null to somebody who is not live', async () => {
    const { author } = await liveMessage();
    const { data, reader } = await watch(author.userId.value);
    expect(data).toBeNull();
    await reader.cancel();
  });
});
