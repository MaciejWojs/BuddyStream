import { describe, expect, it } from 'bun:test';

import { Channel } from '@/modules/channels/domain/entities/Channel';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

describe('GetChannelIngest', () => {
  it('gives the owner the address and the key of the channel', async () => {
    const { createChannel, getChannelIngest } = appTest();
    const channel = await createChannel.execute(new UserId());

    expect(await getChannelIngest.execute(channel.ownerId, channel.id)).toEqual({
      server: 'rtmps://a1b2c3.global-contribute.live-video.net:443/app/',
      streamKey: `sk_eu-central-1_${channel.id.value}`
    });
  });

  it('hides a missing channel and a channel of someone else', async () => {
    const { createChannel, getChannelIngest } = appTest();
    const channel = await createChannel.execute(new UserId());
    const notFound = expect.objectContaining({ code: 'channel.not_found' });

    await expect(getChannelIngest.execute(new UserId(), channel.id)).rejects.toEqual(notFound);
    await expect(getChannelIngest.execute(channel.ownerId, new ChannelId())).rejects.toEqual(notFound);
  });

  it('rejects a channel created without video', async () => {
    const { channels, getChannelIngest } = appTest();
    const channel = new Channel(new ChannelId(), new UserId(), null, new Date(), null);
    await channels.save(channel);

    await expect(getChannelIngest.execute(channel.ownerId, channel.id)).rejects.toEqual(
      expect.objectContaining({ code: 'channel.video.not_configured' })
    );
  });
});
