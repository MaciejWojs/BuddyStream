import { describe, expect, it, spyOn } from 'bun:test';

import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

describe('ReplaceStreamKey', () => {
  it('gives the owner a new key and changes nothing else', async () => {
    const { channels, createChannel, getChannelIngest, replaceStreamKey } = appTest();
    const channel = await createChannel.execute(new UserId());
    const before = await getChannelIngest.execute(channel.ownerId, channel.id);

    await replaceStreamKey.execute(channel.ownerId, channel.id);

    expect(await getChannelIngest.execute(channel.ownerId, channel.id)).toEqual({
      server: before.server,
      streamKey: `${before.streamKey}_new`
    });
    expect((await channels.findById(channel.id))?.ivs?.arn).toEqual(channel.ivs?.arn);
  });

  it('leaves the key of someone else alone', async () => {
    const { createChannel, replaceStreamKey, video } = appTest();
    const channel = await createChannel.execute(new UserId());
    const replace = spyOn(video, 'replaceStreamKey');

    await expect(replaceStreamKey.execute(new UserId(), channel.id)).rejects.toEqual(
      expect.objectContaining({ code: 'channel.not_found' })
    );
    expect(replace).not.toHaveBeenCalled();
  });
});
