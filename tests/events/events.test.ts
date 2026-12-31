import { describe, expect, it, setSystemTime, spyOn } from 'bun:test';

import { randomUUIDv7 } from 'bun';
import { sign } from 'hono/jwt';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { userEvents } from '@/infrastructure/sse/UserEvents';
import { Follow } from '@/modules/follows/domain/entities/Follow';
import { FollowId } from '@/modules/follows/domain/value-objects/FollowId';
import { NotificationRepository } from '@/modules/notifications/infrastructure/repository/Notification.repository';
import { broadcastStreams } from '@/modules/streams/api/streamBroadcast';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { User } from '@/modules/users/domain/entities/User';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../appTestContext';
import { account } from '../authorization/application/fixtures';

const startedAt = new Date('2026-01-01T00:00:00.000Z');

async function open(userId: UserId, secondsLeft = 60, sid = randomUUIDv7()) {
  const exp = Math.floor(Date.now() / 1000) + secondsLeft;
  const token = await sign(
    { exp, sid, sub: userId.value },
    EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET'),
    'HS256'
  );
  const { events, repositories } = appTest();
  broadcastStreams(events, userEvents, { emitToRoom() {} });
  const response = await createHttpApp(repositories, events).request('/api/v1/events', {
    headers: { cookie: `accessToken=${token}` }
  });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  return { next: async () => (await reader.read()).value, reader, response };
}

/** A stream of a user called ada, who is saved as well: the announcement says their name. */
async function readyStream(ownerId: UserId) {
  const { createChannel, createStream, users } = appTest();
  const { email, password, username } = account('ada', 'ada@example.com');
  await users.save(new User(ownerId, username, email, password, null, null, new Date(), null));
  const channel = await createChannel.execute(ownerId);
  return createStream.execute(ownerId, channel.id, new StreamTitle('Wieczór'), new StreamDescription('Rozmowa'));
}

describe('GET /events', () => {
  it('tells a follower that the stream is public, but not that the video has arrived', async () => {
    const [owner, follower] = [new UserId(), new UserId()];
    const { markStreamLive, publishStream, repositories } = appTest();
    await repositories.followRepository().save(new Follow(new FollowId(), follower, owner, new Date(), null));
    const stream = await readyStream(owner);
    const { next, reader, response } = await open(follower);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(await next()).toBe(': ping\n\n');

    await markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1a2b3c'));
    const message = next();
    expect(await Promise.race([message, Bun.sleep(20).then(() => 'silence')])).toBe('silence');
    const { period } = await publishStream.execute(owner, stream.id);

    const lines = (await message)!.split('\n');
    expect(lines[0]).toBe('event: stream_started');
    expect(JSON.parse(lines[1]!.replace('data: ', ''))).toEqual({
      owner: { avatar_key: null, avatar_placeholder: null, id: owner.value, username: 'ada' },
      startedAt: period.publishedAt!.toISOString(),
      streamId: stream.id.value,
      title: 'Wieczór'
    });
    expect(lines[2]).toBe(`id: ${stream.id.value}`);
    await reader.cancel();
  });

  it('says nothing to someone who does not follow the owner', async () => {
    const owner = new UserId();
    const { markStreamLive, publishStream } = appTest();
    const stream = await readyStream(owner);
    const { next, reader } = await open(new UserId());
    await next();

    await markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1a2b3c'));
    await publishStream.execute(owner, stream.id);

    expect(await Promise.race([next(), Bun.sleep(20).then(() => 'silence')])).toBe('silence');
    await reader.cancel();
  });

  it('ends when the access token expires', async () => {
    setSystemTime(startedAt);
    try {
      const { next, reader } = await open(new UserId(), 1);
      expect(await next()).toBe(': ping\n\n');

      setSystemTime(new Date(startedAt.getTime() + 1000));

      expect((await reader.read()).done).toBe(true);
    } finally {
      setSystemTime();
    }
  });

  it('ends when the instance is stopping', async () => {
    const { next, reader } = await open(new UserId());
    await next();

    userEvents.close();

    expect((await reader.read()).done).toBe(true);
  });

  it('ends only the connections of the session that has ended', async () => {
    const [user, sid] = [new UserId(), randomUUIDv7()];
    const [ended, other] = [await open(user, 60, sid), await open(user)];
    await Promise.all([ended.next(), other.next()]);

    userEvents.closeSession(sid);

    expect((await ended.reader.read()).done).toBe(true);
    expect(await Promise.race([other.next(), Bun.sleep(20).then(() => 'open')])).toBe('open');
    await other.reader.cancel();
  });

  it('rejects an expired token', async () => {
    expect((await open(new UserId(), -1)).response.status).toBe(401);
  });

  it('makes the stream public even when the announcement fails', async () => {
    const owner = new UserId();
    const { markStreamLive, publishStream, repositories } = appTest();
    await repositories.followRepository().save(new Follow(new FollowId(), new UserId(), owner, new Date(), null));
    const stream = await readyStream(owner);
    const notifications = spyOn(NotificationRepository.prototype, 'addForFollowers').mockRejectedValue(
      new Error('unavailable')
    );
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    try {
      await markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1a2b3c'));
      const published = await publishStream.execute(owner, stream.id);

      expect(published.isOnAir).toBe(true);
      expect(logged).toHaveBeenCalledTimes(1);
    } finally {
      notifications.mockRestore();
      logged.mockRestore();
    }
  });
});
