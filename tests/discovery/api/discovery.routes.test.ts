import { afterEach, describe, expect, it, setSystemTime } from 'bun:test';

import { DurationMs } from '@/modules/streams/domain/value-objects/DurationMs';
import { RecordingKey } from '@/modules/streams/domain/value-objects/RecordingKey';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { openStreaming, statusCode } from '../../api/streamingClient';
import { liveMessage } from '../../chat/application/fixtures';

async function setup() {
  const context = await liveMessage();
  const { author, owner, stream, useCases } = context;
  await useCases.follows.followUser().execute(author.userId, owner.userId);
  await useCases.statistics.reportViewers().execute(stream.id, 'instance', 7);
  const { accessToken, client, cookie } = openStreaming();
  const { api } = client;
  return {
    ...context,
    api: api.v1,
    live: { followers: 1, id: stream.id.value, owner: { username: 'ada' }, status: 'live', viewers: 7 },
    session: async (user: UserId) => cookie(await accessToken(user.value))
  };
}

const end = ({ stream, streams }: Awaited<ReturnType<typeof setup>>) =>
  streams.change(stream.id, (current) => current.markEnded(new Date('2026-01-01T01:00:00.000Z')));

describe('GET /streams', () => {
  it('lists only live streams, with viewers and followers', async () => {
    const context = await setup();
    const list = async () => (await context.api.streams.$get()).json();

    expect(await list()).toMatchObject([context.live]);

    await end(context);
    expect(await list()).toEqual([]);
  });

  it('never shows the e-mail', async () => {
    const { api } = await setup();
    expect(await (await api.streams.$get()).text()).not.toContain('ada@example.com');
  });
});

describe('GET /channels/{username}', () => {
  it('gives the user with the live stream', async () => {
    const context = await setup();
    const get = async (username: string) =>
      (await context.api.channels[':username'].$get({ param: { username } })).json();

    expect(await get('ada')).toMatchObject({ followers: 1, owner: { username: 'ada' }, stream: context.live });
    expect(await get('bob')).toMatchObject({ followers: 0, owner: { username: 'bob' }, stream: null });

    await end(context);
    expect(await get('ada')).toMatchObject({ stream: null });
  });

  it('answers 404 for an unknown name', async () => {
    const { api } = await setup();
    expect(statusCode(await api.channels[':username'].$get({ param: { username: 'nobody' } }))).toBe(404);
  });

  it('refuses a name with the NUL character', async () => {
    const { api } = await setup();
    expect(statusCode(await api.channels[':username'].$get({ param: { username: 'a%00b' } }))).toBe(422);
  });
});

describe('GET /users/me/following', () => {
  it('lists the users that the caller follows', async () => {
    const { api, author, owner, session } = await setup();
    const list = async (user: UserId) => (await api.users.me.following.$get(await session(user))).json();

    expect(await list(author.userId)).toMatchObject([{ followers: 1, owner: { username: 'ada' } }]);
    expect(await list(owner.userId)).toEqual([]);
  });
});

describe('GET /search', () => {
  it('finds streams by title and owner, and only channels among the users', async () => {
    const { api, live } = await setup();
    const search = async (q: string) => (await api.search.$get({ query: { q } })).json();
    const channel = { followers: 1, owner: { username: 'ada' } };

    expect(await search(' wiecz ')).toMatchObject({ channels: [], recordings: [], streams: [live] });
    expect(await search('AD')).toMatchObject({ channels: [channel], streams: [live] });
    expect(await search('bob')).toEqual({ channels: [], recordings: [], streams: [] });
  });

  it.each([' ', 'a\0b'])('refuses the query %j', async (q) => {
    const { api } = await setup();
    expect(statusCode(await api.search.$get({ query: { q } }))).toBe(422);
  });
});

describe('GET /recordings', () => {
  const endedAt = new Date('2026-01-01T01:00:00.000Z');

  afterEach(() => {
    setSystemTime();
  });

  async function recorded() {
    const context = await setup();
    const { api, stream, streams } = context;
    setSystemTime(endedAt);
    await streams.change(stream.id, (current) => current.markEnded(endedAt, true));
    const add = () =>
      streams.change(stream.id, (current) =>
        current.addRecording(new RecordingKey('path/master.m3u8'), new DurationMs(3_600_000))
      );
    const list = async () => (await api.recordings.$get()).json();
    const get = (id: StreamId) => api.recordings[':streamId'].$get({ param: { streamId: id.value } });
    return { ...context, add, get, list };
  }

  it('shows a recording everywhere once it is ready', async () => {
    const { add, api, get, list, stream } = await recorded();
    expect(await list()).toEqual([]);
    expect(statusCode(await get(stream.id))).toBe(404);

    await add();
    const recording = { durationMs: 3_600_000, followers: 1, id: stream.id.value, owner: { username: 'ada' } };
    expect(await list()).toMatchObject([recording]);
    expect(await (await get(stream.id)).json()).toMatchObject({
      ...recording,
      playbackUrl: 'https://recordings.example/path/master.m3u8'
    });
    expect(await (await api.channels[':username'].$get({ param: { username: 'ada' } })).json()).toMatchObject({
      recordings: [recording],
      stream: null
    });
    expect(await (await api.search.$get({ query: { q: 'wiecz' } })).json()).toMatchObject({ recordings: [recording] });
    expect(await (await api.channels[':username'].$get({ param: { username: 'bob' } })).json()).toMatchObject({
      recordings: []
    });
  });

  it('hides a recording before the storage deletes it', async () => {
    const { add, get, list, stream } = await recorded();
    await add();

    setSystemTime(new Date('2026-01-30T01:00:00.000Z'));
    expect(await list()).toEqual([]);
    expect(statusCode(await get(stream.id))).toBe(404);
  });
});
