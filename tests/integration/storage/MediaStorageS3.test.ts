import { describe, expect, it } from 'bun:test';

import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';

import { options, request } from './s3';

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('MediaStorageS3', () => {
  it.each(['png', 'webp'])('stores an image as %s and removes it', async (type) => {
    const storage = createMediaStorageS3(options());
    const key = `avatars/ada/face.${type}`;

    await storage.upload(async (file) => {
      await file(key).write(pixel);
    });
    const stored = await request(key);

    expect(stored.headers.get('content-type')).toBe(`image/${type}`);
    expect(Buffer.from(await stored.bytes())).toEqual(pixel);

    await storage.delete(key);
    expect((await request(key)).status).toBe(404);
  });
});
