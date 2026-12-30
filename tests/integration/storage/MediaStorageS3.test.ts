import { describe, expect, it } from 'bun:test';

import { storeImage } from '@/shared/media/encodeImage';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';

import { startS3 } from './s3';

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('MediaStorageS3', () => {
  const s3 = startS3();

  it.each(['png', 'webp'])('stores an image as %s and removes it', async (type) => {
    const storage = createMediaStorageS3(s3.options());
    const key = `avatars/ada/face.${type}`;

    await storeImage(new Bun.Image(pixel), storage, 'avatars/ada/face');
    const stored = await s3.request(key);

    expect(stored.headers.get('content-type')).toBe(`image/${type}`);
    expect(await new Bun.Image(await stored.bytes()).metadata()).toMatchObject({ format: type, height: 1, width: 1 });

    await storage.delete(key);
    expect((await s3.request(key)).status).toBe(404);
  });
});
