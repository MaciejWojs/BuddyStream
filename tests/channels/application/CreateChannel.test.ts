import { describe, expect, it, spyOn } from 'bun:test';

import { CreateChannel } from '@/modules/channels/application/usecases/CreateChannel';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

describe('CreateChannel', () => {
  it('creates a channel with its IVS channel and an encrypted key', async () => {
    const { channels, createChannel, video } = appTest();
    const ownerId = new UserId();

    const created = await createChannel.execute(ownerId);

    expect(created.ownerId.value).toBe(ownerId.value);
    const [arn = '', ivs] = [...video.channels][0] ?? [];
    expect(created.ivs?.arn.value).toBe(arn);
    expect(ivs?.name).toBe(created.id.value);
    expect(created.ivs?.encryptedStreamKey.value).not.toContain(ivs?.streamKey);
    expect((await channels.findById(created.id))?.ownerId.value).toBe(ownerId.value);
    expect((await channels.findByOwnerId(ownerId))?.id.value).toBe(created.id.value);
  });

  it('creates a channel without video when IVS is not configured', async () => {
    const { channels } = appTest();

    const created = await new CreateChannel(channels).execute(new UserId());

    expect((await channels.findById(created.id))?.ivs).toBeNull();
  });

  it('removes the IVS channel when the channel cannot be saved', async () => {
    const { createChannel, video } = appTest();
    spyOn(ChannelRepository.prototype, 'save').mockRejectedValueOnce(new Error('database is down'));

    await expect(createChannel.execute(new UserId())).rejects.toThrow('database is down');

    expect(video.channels.size).toBe(0);
  });

  it('rejects a second channel for the same owner', async () => {
    const { createChannel, video } = appTest();
    const ownerId = new UserId();
    await createChannel.execute(ownerId);

    await expect(createChannel.execute(ownerId)).rejects.toEqual(
      expect.objectContaining({ code: 'channel.already_exists', message: 'Channel already exists' })
    );
    expect(video.channels.size).toBe(1);
  });
});
