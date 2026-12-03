import { describe, expect, it } from 'bun:test';

import { CreateChannel } from '@/modules/channels/application/usecases/CreateChannel';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChannelDaoTest } from '@/modules/channels/infrastructure/dao/Channel.dao.test';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { CreateStream } from '@/modules/streams/application/usecases/CreateStream';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { StreamDaoTest } from '@/modules/streams/infrastructure/dao/Stream.dao.test';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

function setup() {
  const channels = new ChannelRepository(new ChannelDaoTest());
  const streams = new StreamRepository(new StreamDaoTest());
  return {
    channels,
    streams,
    createChannel: new CreateChannel(channels),
    createStream: new CreateStream(streams, channels)
  };
}

describe('CreateStream', () => {
  it('creates a ready stream when the owner has a channel and no active stream', async () => {
    const { streams, createChannel, createStream } = setup();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);

    const created = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    expect(created.status.value).toBe('ready');
    expect(created.status.isActive).toBe(true);
    expect(created.period.startedAt).toBeNull();
    expect(created.ivsStreamId).toBeNull();
    expect((await streams.findById(created.id))?.channelId.value).toBe(channel.id.value);
    expect((await streams.findActiveByChannelId(channel.id))?.id.value).toBe(created.id.value);
  });

  it('rejects a stream when the channel does not exist', async () => {
    const { createStream } = setup();

    await expect(
      createStream.execute(new UserId(), new ChannelId(), new StreamTitle('Wieczór'), new StreamDescription('Rozmowa'))
    ).rejects.toEqual(expect.objectContaining({ code: 'stream.channel.not_found', message: 'Channel not found' }));
  });

  it('rejects a stream for a channel owned by someone else', async () => {
    const { createChannel, createStream } = setup();
    const channel = await createChannel.execute(new UserId());

    await expect(
      createStream.execute(new UserId(), channel.id, new StreamTitle('Wieczór'), new StreamDescription('Rozmowa'))
    ).rejects.toEqual(expect.objectContaining({ code: 'stream.channel.not_found' }));
  });

  it('rejects a second active stream on the same channel', async () => {
    const { createChannel, createStream } = setup();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    await createStream.execute(ownerId, channel.id, new StreamTitle('Wieczór'), new StreamDescription('Rozmowa'));

    await expect(
      createStream.execute(ownerId, channel.id, new StreamTitle('Drugi'), new StreamDescription('Jeszcze raz'))
    ).rejects.toEqual(
      expect.objectContaining({ code: 'stream.already_active', message: 'Channel already has an active stream' })
    );
  });
});
