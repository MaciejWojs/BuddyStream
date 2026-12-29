import { describe, expect, it, spyOn } from 'bun:test';

import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { appTest } from '../appTestContext';
import { account } from '../authorization/application/fixtures';
import { openStreaming, statusCode } from './streamingClient';

/** `ada` streams, `root` is an administrator, `bob` watches. */
async function setup() {
  const context = appTest();
  const { assignGlobalRole, channels, createChannel, createStream, events, repositories, streams, users, video } =
    context;
  await new AuthorizationSeed(repositories).execute();
  const [ada, bob, root] = [
    account('ada', 'ada@example.com'),
    account('bob', 'bob@example.com'),
    account('root', 'root@example.com')
  ];
  await Promise.all([ada, bob, root].map((user) => users.save(user)));
  const admin = await repositories.globalRoleRepository().findByName('admin');
  await assignGlobalRole.execute(root.userId, admin!.id);

  const channel = await createChannel.execute(ada.userId);
  const arn = channel.ivs!.arn.value;
  const stream = await createStream.execute(
    ada.userId,
    channel.id,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa')
  );
  const ended: string[] = [];
  events.on('stream.ended', ({ streamId }) => {
    ended.push(streamId.value);
  });
  const { accessToken, client, cookie } = openStreaming();
  return {
    ...context,
    ada,
    bob,
    end: async (user: typeof ada) =>
      client.api.v1.streams[':streamId'].end.$post({
        ...cookie(await accessToken(user.userId.value)),
        param: { streamId: stream.id.value }
      }),
    ended,
    goLive: async () => {
      video.sessions = [{ channelArn: arn, id: 'st-1', startedAt: new Date() }];
      await streams.change(stream.id, (current) => current.markLive(new Date(), new IvsStreamId('st-1')));
    },
    key: async () => (await channels.findById(channel.id))?.ivs?.encryptedStreamKey.value,
    permissions: async (user: typeof ada) => {
      const response = await client.api.v1.users.me.permissions.$get(cookie(await accessToken(user.userId.value)));
      return response.json();
    },
    root,
    status: async () => (await streams.findById(stream.id))?.status.value,
    stream
  };
}

describe('GET /users/me/permissions', () => {
  it('lists the codes of the global roles', async () => {
    const { ada, permissions, root } = await setup();

    expect(await permissions(ada)).toEqual([]);
    expect(await permissions(root)).toEqual(['CHAT.BLOCK', 'CHAT.DELETE', 'CHAT.RESTORE', 'STREAM.END', 'USER.MANAGE']);
  });
});

describe('POST /streams/{streamId}/end', () => {
  it('lets the owner end the stream and keep the key', async () => {
    const { ada, end, ended, goLive, key, status, stream, video } = await setup();
    await goLive();
    const before = await key();

    expect(statusCode(await end(ada))).toBe(204);

    expect(await status()).toBe('ended');
    expect(ended).toEqual([stream.id.value]);
    expect(video.sessions).toEqual([]);
    expect(await key()).toBe(before);
    expect(statusCode(await end(ada))).toBe(409);
  });

  it('takes the key away when an administrator ends the stream', async () => {
    const { end, ended, goLive, key, root, status, stream, video } = await setup();
    await goLive();
    const before = await key();

    expect(statusCode(await end(root))).toBe(204);

    expect(await status()).toBe('ended');
    expect(ended).toEqual([stream.id.value]);
    expect(video.sessions).toEqual([]);
    expect(await key()).not.toBe(before);
  });

  it('refuses everybody else', async () => {
    const { bob, end, goLive, status } = await setup();
    await goLive();

    const response = await end(bob);

    expect(statusCode(response)).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'permission.denied' });
    expect(await status()).toBe('live');
  });

  it('refuses to end a stream that has not started', async () => {
    const { ada, end } = await setup();

    expect(statusCode(await end(ada))).toBe(409);
  });

  it('leaves the stream live when IVS fails, so that the owner can try again', async () => {
    const { ada, end, goLive, status, video } = await setup();
    await goLive();
    spyOn(console, 'error').mockImplementation(() => {});
    spyOn(video, 'stopStream').mockRejectedValueOnce(new Error('IVS is down'));

    expect(statusCode(await end(ada))).toBe(500);
    expect(await status()).toBe('live');
    expect(statusCode(await end(ada))).toBe(204);
  });
});
