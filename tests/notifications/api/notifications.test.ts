import { afterEach, describe, expect, it, setSystemTime } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

const STORED_MS = APP_CONFIG.domain.limits.notifications.stored_seconds * 1_000;

/** Ada streams, bob follows her and eve does not. Nobody is connected to `/events`. */
async function setup() {
  const { createChannel, createStream, markStreamLive, publishStream, streams, useCases, users } = appTest();
  const [ada, bob, eve] = ['ada', 'bob', 'eve'].map((name) => account(name, `${name}@example.com`));
  for (const user of [ada!, bob!, eve!]) {
    await users.save(user);
  }
  await useCases.follows.followUser().execute(bob!.userId, ada!.userId);
  const channel = await createChannel.execute(ada!.userId);
  const { accessToken, client, cookie } = openStreaming();
  const as = async (user = bob!) => cookie(await accessToken(user.userId.value));

  return {
    ada: ada!,
    bob: bob!,
    eve: eve!,
    list: async (user = bob!) => {
      const response = await client.api.v1.notifications.$get(await as(user));
      if (response.status !== 200) {
        throw new Error('notifications were not listed');
      }
      return response.json();
    },
    markRead: async () => client.api.v1.notifications.read.$put(await as()),
    async startStream(title: string) {
      const stream = await createStream.execute(
        ada!.userId,
        channel.id,
        new StreamTitle(title),
        new StreamDescription('Rozmowa')
      );
      await markStreamLive.execute(stream.id, new Date(), new IvsStreamId('st-1'));
      await publishStream.execute(ada!.userId, stream.id);
      await streams.change(stream.id, (current) => current.markEnded(new Date()));
      return stream;
    }
  };
}

describe('/notifications', () => {
  afterEach(() => {
    setSystemTime();
  });

  it('keeps for a follower what started while they were away', async () => {
    const { ada, eve, list, startStream } = await setup();
    const first = await startStream('Wieczór');
    const second = await startStream('Poranek');

    expect(await list()).toEqual([
      {
        isRead: false,
        owner: { avatar_key: null, avatar_placeholder: null, id: ada.userId.value, username: 'ada' },
        startedAt: expect.any(String),
        streamId: second.id.value,
        title: 'Poranek'
      },
      expect.objectContaining({ streamId: first.id.value, title: 'Wieczór' })
    ]);
    expect(await list(eve)).toEqual([]);
  });

  it('marks as read only what has already come', async () => {
    const { list, markRead, startStream } = await setup();
    await startStream('Wieczór');

    expect(statusCode(await markRead())).toBe(204);
    await startStream('Poranek');

    expect((await list()).map(({ isRead, title }) => [title, isRead])).toEqual([
      ['Poranek', false],
      ['Wieczór', true]
    ]);
  });

  it('leaves out who has turned them off', async () => {
    const { bob, list, startStream } = await setup();
    await appTest().useCases.settings.changeUserSettings().execute(bob.userId, { notifiesStreams: false });
    await startStream('Wieczór');

    expect(await list()).toEqual([]);
  });

  it('forgets the old ones', async () => {
    const { list, startStream } = await setup();
    await startStream('Wieczór');

    setSystemTime(Date.now() + STORED_MS + 1_000);
    expect(await list()).toEqual([]);
    await startStream('Poranek');
    expect(appTest().notifications.rows).toHaveLength(1);
  });

  it('refuses a token signed with another secret', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const token = await accessToken(userId(), 'not-the-server-secret');

    expect(statusCode(await client.api.v1.notifications.$get(cookie(token)))).toBe(401);
  });
});
