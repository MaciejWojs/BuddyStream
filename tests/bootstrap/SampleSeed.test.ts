import { beforeEach, describe, expect, it } from 'bun:test';

import { streamers, viewers } from '@/bootstrap/sampleData';
import { SampleSeed } from '@/bootstrap/SampleSeed';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { appTest } from '../appTestContext';

const PASSWORD = 'Sample-seed-2026!x';

describe('SampleSeed', () => {
  beforeEach(async () => {
    await new AuthorizationSeed(appTest().repositories).execute();
  });

  it('adds accounts that can sign in and streams that can be watched', async () => {
    const { channels, loginUser, repositories, streams, users } = appTest();

    expect(await new SampleSeed(repositories).execute(PASSWORD)).toBe(true);

    for (const username of [...streamers.map((streamer) => streamer.username), ...viewers]) {
      expect(await loginUser.execute(new Email(`${username}@example.com`), PASSWORD)).toBeDefined();
    }
    const [{ username, live, past }] = streamers as [(typeof streamers)[0]];
    const owner = await users.findByUsername(new Username(username));
    const channel = await channels.findByOwnerId(owner!.userId);
    const stream = await streams.findActiveByChannelId(channel!.id);
    expect(stream).toMatchObject({ isOnAir: true, title: { value: live!.title } });
    expect((await streams.findLastEnded(channel!.id))?.title.value).toBe(past[0]!.title);
    expect(await repositories.followRepository().countFollowers(owner!.userId)).toBe(viewers.length);
    expect(await repositories.chatMessageRepository().findRecentByStream(stream!.id, 50)).not.toBeEmpty();
  });

  it('creates nothing in IVS', async () => {
    const { channels, repositories, users } = appTest();
    await new SampleSeed(repositories).execute(PASSWORD);

    const owner = await users.findByUsername(new Username(streamers[0]!.username));
    expect((await channels.findByOwnerId(owner!.userId))?.ivs).toBeNull();
  });

  it('changes nothing when it runs again', async () => {
    const { repositories } = appTest();
    const seed = new SampleSeed(repositories);
    await seed.execute(PASSWORD);

    expect(await seed.execute(PASSWORD)).toBe(false);
  });

  it('refuses a weak password', async () => {
    const seed = new SampleSeed(appTest().repositories);

    await expect(seed.execute('password123456')).rejects.toThrow('not strong enough');
  });
});
