import { afterEach, describe, expect, it, setSystemTime } from 'bun:test';

import { DurationMs } from '@/modules/streams/domain/value-objects/DurationMs';
import { RecordingKey } from '@/modules/streams/domain/value-objects/RecordingKey';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { openStreaming, statusCode } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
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

describe('recordings', () => {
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
    const param = { streamId: stream.id.value };
    const get = async (user?: UserId) => {
      const cookie = user && `accessToken=${(await context.session(user)).cookie.accessToken}`;
      return api.recordings[':streamId'].$get({ param }, { headers: cookie ? { cookie } : {} });
    };
    const show = async (user: UserId, isPublic = true) => {
      const session = await context.session(user);
      return statusCode(
        await api.streams[':streamId'].recording.$patch({ ...session, json: { public: isPublic }, param })
      );
    };
    const remove = async (user: UserId) =>
      statusCode(await api.streams[':streamId'].recording.$delete({ ...(await context.session(user)), param }));
    const listOwn = async (user: UserId) => (await api.users.me.recordings.$get(await context.session(user))).json();
    return { ...context, add, get, list, listOwn, remove, show };
  }

  it('shows a recording only to its owner until they publish it', async () => {
    const { add, api, author, get, list, listOwn, owner, show, stream } = await recorded();
    const search = async () => (await api.search.$get({ query: { q: 'wiecz' } })).json();
    expect(await listOwn(owner.userId)).toMatchObject([{ id: stream.id.value, status: 'processing' }]);
    expect(await show(owner.userId)).toBe(404);

    await add();
    expect(await listOwn(owner.userId)).toMatchObject([{ durationMs: 3_600_000, publishedAt: null, status: 'ready' }]);
    expect(await listOwn(author.userId)).toEqual([]);
    expect(await list()).toEqual([]);
    expect(await search()).toMatchObject({ recordings: [] });
    expect(statusCode(await get())).toBe(404);
    expect(statusCode(await get(author.userId))).toBe(404);
    expect(statusCode(await get(owner.userId))).toBe(200);
    expect(await show(author.userId)).toBe(404);

    expect(await show(owner.userId)).toBe(204);
    expect(await list()).toHaveLength(1);
    expect(await show(owner.userId, false)).toBe(204);
    expect(await list()).toEqual([]);
  });

  it('deletes a recording with its files, only for its owner', async () => {
    const { add, author, get, listOwn, owner, remove } = await recorded();
    const { recordings } = appTest();
    expect(await remove(owner.userId)).toBe(404);
    await add();
    expect(await remove(author.userId)).toBe(404);

    expect(await remove(owner.userId)).toBe(204);
    expect(recordings.deleted).toEqual(['path/master.m3u8']);
    expect(await listOwn(owner.userId)).toEqual([]);
    expect(statusCode(await get(owner.userId))).toBe(404);
  });

  it('shows a public recording everywhere', async () => {
    const { add, api, get, list, owner, show, stream } = await recorded();
    await add();
    await show(owner.userId);
    const recording = { durationMs: 3_600_000, followers: 1, id: stream.id.value, owner: { username: 'ada' } };
    expect(await list()).toMatchObject([recording]);
    expect(await (await get()).json()).toMatchObject({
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
    const { add, get, list, listOwn, owner, show } = await recorded();
    await add();
    await show(owner.userId);

    setSystemTime(new Date('2026-01-30T01:00:00.000Z'));
    expect(await list()).toEqual([]);
    expect(await listOwn(owner.userId)).toEqual([]);
    expect(statusCode(await get())).toBe(404);
  });
});
