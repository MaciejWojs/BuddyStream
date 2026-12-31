import { describe, expect, it } from 'bun:test';

import { Channel } from '@/modules/channels/domain/entities/Channel';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { IvsBinding } from '@/modules/channels/domain/value-objects/IvsBinding';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChannelDaoTest } from '../dao/Channel.dao.test';

function repository() {
  return new ChannelRepository(new ChannelDaoTest());
}

function channel(ownerId = new UserId(), ivs: IvsBinding | null = null) {
  return new Channel(
    new ChannelId(),
    ownerId,
    ivs,
    { recordings: false, streams: false },
    new Date('2026-01-01T00:00:00.000Z'),
    null
  );
}

function binding(arn: string) {
  return IvsBinding.create({
    arn,
    ingestEndpoint: 'a1b2c3.global-contribute.live-video.net',
    playbackUrl: 'https://example.com/playback',
    encryptedStreamKey: 'ciphertext'
  });
}

describe('ChannelRepository', () => {
  it('returns null when the channel does not exist', async () => {
    const channels = repository();
    const missing = channel();

    expect(await channels.findById(missing.id)).toBeNull();
    expect(await channels.findByOwnerId(missing.ownerId)).toBeNull();
  });

  it('saves a channel without an IVS binding and finds it by id and owner', async () => {
    const channels = repository();
    const created = channel();

    await channels.save(created);

    const byId = await channels.findById(created.id);
    const byOwner = await channels.findByOwnerId(created.ownerId);

    expect(byId?.id.value).toBe(created.id.value);
    expect(byOwner?.ownerId.value).toBe(created.ownerId.value);
    expect(byId?.ivs).toBeNull();
    expect(byId?.createdAt.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });

  it('rejects a second channel for the same owner', async () => {
    const channels = repository();
    const ownerId = new UserId();
    await channels.save(channel(ownerId));

    await expect(channels.save(channel(ownerId))).rejects.toEqual(
      expect.objectContaining({ code: 'channel.already_exists' })
    );
  });

  it('rejects a second channel with the same IVS ARN', async () => {
    const channels = repository();
    const ivs = binding('arn:aws:ivs:eu-central-1:123456789012:channel/Abcd1234');
    await channels.save(channel(new UserId(), ivs));

    await expect(channels.save(channel(new UserId(), ivs))).rejects.toEqual(
      expect.objectContaining({ code: 'channel.already_exists' })
    );
  });
});
