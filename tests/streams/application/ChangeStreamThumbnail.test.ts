import { describe, expect, it } from 'bun:test';

import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { imageObjectKey } from '@/shared/media/encodeImage';

import { appTest } from '../../appTestContext';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

describe('ChangeStreamThumbnail', () => {
  it('stores the image and a Bun placeholder together', async () => {
    const { streams, media, createChannel, createStream, changeThumbnail } = appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const stream = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    const updated = await changeThumbnail.execute(ownerId, stream.id, PNG);

    expect(updated.thumbnailKey?.value.startsWith(`thumbnails/${stream.id.value}/`)).toBe(true);
    expect(updated.thumbnailPlaceholder?.startsWith('data:image/')).toBe(true);
    const png = media.get(imageObjectKey(updated.thumbnailKey?.value ?? '', 'png'));
    const webp = media.get(imageObjectKey(updated.thumbnailKey?.value ?? '', 'webp'));
    expect(png?.[0]).toBe(0x89);
    expect(webp?.[0]).toBe(0x52);
    expect(media.size).toBe(2);
    expect((await streams.findById(stream.id))?.thumbnailKey?.value).toBe(updated.thumbnailKey?.value);
    expect((await streams.findById(stream.id))?.thumbnailPlaceholder).toBe(updated.thumbnailPlaceholder);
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

    await expect(changeThumbnail.execute(ownerId, stream.id, new TextEncoder().encode('not an image'))).rejects.toEqual(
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
