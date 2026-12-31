import { describe, expect, it } from 'bun:test';

import { openStreaming, userId } from '../../api/streamingClient';
import { liveMessage } from '../../chat/application/fixtures';

describe('GET /users/me/channel', () => {
  it('gives the own channel with the stream that has not ended', async () => {
    const { author, owner, stream, streams } = await liveMessage();
    const { accessToken, client, cookie } = openStreaming();
    const get = async (id: string) => (await client.api.v1.users.me.channel.$get(cookie(await accessToken(id)))).json();

    expect(await get(owner.userId.value)).toMatchObject({
      id: stream.channelId.value,
      stream: {
        id: stream.id.value,
        publishedAt: '2026-01-01T00:00:00.000Z',
        startedAt: '2026-01-01T00:00:00.000Z',
        status: 'live'
      }
    });
    expect(await get(author.userId.value)).toBeNull();
    expect(await get(userId())).toBeNull();

    await streams.change(stream.id, (current) => current.markEnded(new Date('2026-01-01T01:00:00.000Z')));
    expect(await get(owner.userId.value)).toMatchObject({ stream: null });
  });
});
