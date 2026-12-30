import { describe, expect, it } from 'bun:test';

import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

const PNG = new Blob([
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
]);

describe('ChangeStreamThumbnail', () => {
  it('changes the thumbnail when the worker has made its sizes, also if the stream started meanwhile', async () => {
    const { changeThumbnail, createChannel, createStream, finishImages, imageJobs, markStreamLive, streams } =
      appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const stream = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    await changeThumbnail.execute(ownerId, stream.id, PNG);
    const { target } = imageJobs[0]!;
    expect(target).toStartWith(`thumbnails/${stream.id.value}/`);
    await markStreamLive.execute(stream.id, new Date(), new IvsStreamId('st-1'));
    await finishImages();

    const saved = (await streams.findById(stream.id))!;
    expect(saved.thumbnailKey?.value).toBe(target);
    expect(saved.thumbnailPlaceholder).toStartWith('data:image/');
    expect(saved.status.value).toBe('live');
  });

  it('leaves the stream unchanged when the bytes are not an image', async () => {
    const { streams, media, createChannel, createStream, changeThumbnail } = appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const stream = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    await expect(changeThumbnail.execute(ownerId, stream.id, new Blob(['not an image']))).rejects.toEqual(
      expect.objectContaining({ code: 'stream.thumbnail.invalid', message: 'Invalid thumbnail image' })
    );
    expect((await streams.findById(stream.id))?.thumbnailKey).toBeNull();
    expect(media.size).toBe(0);
  });

  it('rejects a missing stream before uploading', async () => {
    const { media, changeThumbnail } = appTest();

    await expect(changeThumbnail.execute(new UserId(), new StreamId(), PNG)).rejects.toEqual(
      expect.objectContaining({ code: 'stream.not_found', message: 'Stream not found' })
    );
    expect(media.size).toBe(0);
  });

  it('rejects an owner of another channel', async () => {
    const { streams, media, createChannel, createStream, changeThumbnail } = appTest();
    const channel = await createChannel.execute(new UserId());
    const stream = await createStream.execute(
      channel.ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    await expect(changeThumbnail.execute(new UserId(), stream.id, PNG)).rejects.toEqual(
      expect.objectContaining({ code: 'stream.channel.not_found', message: 'Channel not found' })
    );
    expect((await streams.findById(stream.id))?.thumbnailKey).toBeNull();
    expect(media.size).toBe(0);
  });
});
