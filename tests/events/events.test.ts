import { describe, expect, it, setSystemTime, spyOn } from 'bun:test';

import { sign } from 'hono/jwt';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { userEvents } from '@/infrastructure/sse/UserEvents';
import { Follow } from '@/modules/follows/domain/entities/Follow';
import { FollowId } from '@/modules/follows/domain/value-objects/FollowId';
import { FollowRepository } from '@/modules/follows/infrastructure/repository/Follow.repository';
import { broadcastStreams } from '@/modules/streams/api/streamBroadcast';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { User } from '@/modules/users/domain/entities/User';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../appTestContext';
import { account } from '../authorization/application/fixtures';

const startedAt = new Date('2026-01-01T00:00:00.000Z');

async function open(userId: UserId, secondsLeft = 60) {
  const exp = Math.floor(Date.now() / 1000) + secondsLeft;
  const token = await sign({ exp, sub: userId.value }, EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET'), 'HS256');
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
  it('tells a follower that the stream is live', async () => {
    const [owner, follower] = [new UserId(), new UserId()];
    const { markStreamLive, repositories } = appTest();
    await repositories.followRepository().save(new Follow(new FollowId(), follower, owner, new Date(), null));
    const stream = await readyStream(owner);
    const { next, reader, response } = await open(follower);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(await next()).toBe(': ping\n\n');

    await markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1a2b3c'));

    const lines = (await next())!.split('\n');
    expect(lines[0]).toBe('event: stream_started');
    expect(JSON.parse(lines[1]!.replace('data: ', ''))).toEqual({
      owner: { avatar_key: null, avatar_placeholder: null, id: owner.value, username: 'ada' },
      startedAt: startedAt.toISOString(),
      streamId: stream.id.value,
      title: 'Wieczór'
    });
    expect(lines[2]).toBe(`id: ${stream.id.value}`);
    await reader.cancel();
  });

  it('says nothing to someone who does not follow the owner', async () => {
    const stream = await readyStream(new UserId());
    const { next, reader } = await open(new UserId());
    await next();

    await appTest().markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1a2b3c'));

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

  it('rejects an expired token', async () => {
    expect((await open(new UserId(), -1)).response.status).toBe(401);
  });

  it('marks the stream live even when the announcement fails', async () => {
    const owner = new UserId();
    const { markStreamLive, repositories } = appTest();
    await repositories.followRepository().save(new Follow(new FollowId(), new UserId(), owner, new Date(), null));
    const stream = await readyStream(owner);
    const followers = spyOn(FollowRepository.prototype, 'findFollowerIds').mockRejectedValue(new Error('unavailable'));
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    try {
      const live = await markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1a2b3c'));

      expect(live.status.value).toBe('live');
      expect(logged).toHaveBeenCalledTimes(1);
    } finally {
      followers.mockRestore();
      logged.mockRestore();
    }
  });
});
