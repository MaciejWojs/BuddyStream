import { describe, expect, it } from 'bun:test';

import { MediaStorageTest } from '@/shared/media/MediaStorageTest';

const png = new Uint8Array([1, 2, 3]);
const webp = new Uint8Array([4, 5, 6]);

describe('MediaStorage', () => {
  it('stores each object under the key it was given', async () => {
    const media = new MediaStorageTest();

    await media.upload(async (file) => {
      await Bun.write(file('avatars/user/file.png'), png);
      await Bun.write(file('avatars/user/file.webp'), webp);
      await Bun.write(file('thumbnails/stream/file.png'), png);
    });

    expect(media.get('avatars/user/file.png')).toEqual(png);
    expect(media.get('avatars/user/file.webp')).toEqual(webp);
    expect(media.get('thumbnails/stream/file.png')).toEqual(png);
  });

  it('deletes one object and ignores a missing key', async () => {
    const media = new MediaStorageTest();
    await media.upload(async (file) => {
      await Bun.write(file('avatars/user/file.png'), png);
      await Bun.write(file('avatars/user/file.webp'), webp);
    });

    await media.delete('avatars/user/file.png');
    await media.delete('avatars/user/file.png');

    expect(media.get('avatars/user/file.png')).toBeNull();
    expect(media.get('avatars/user/file.webp')).toEqual(webp);
    expect(media.size).toBe(1);
  });
});
