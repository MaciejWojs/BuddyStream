import { describe, expect, it } from 'bun:test';

import { mediaKey } from '@/shared/media/mediaKey';
import { MediaStorageTest } from '@/shared/media/MediaStorageTest';

const png = new Uint8Array([1, 2, 3]);

describe('MediaStorage', () => {
  it('keeps an avatar and a thumbnail under different keys', async () => {
    const media = new MediaStorageTest();
    const avatarKey = mediaKey('avatars', 'user-1');
    const thumbnailKey = mediaKey('thumbnails', 'user-1');

    await media.upload({ key: avatarKey, body: png, contentType: 'image/png' });
    await media.upload({ key: thumbnailKey, body: png, contentType: 'image/jpeg' });

    expect(avatarKey).not.toBe(thumbnailKey);
    expect(media.get(avatarKey)?.contentType).toBe('image/png');
    expect(media.get(thumbnailKey)?.contentType).toBe('image/jpeg');
  });

  it('deletes one object and ignores a missing key', async () => {
    const media = new MediaStorageTest();
    const avatarKey = mediaKey('avatars', 'user-1');
    const thumbnailKey = mediaKey('thumbnails', 'stream-1');
    await media.upload({ key: avatarKey, body: png, contentType: 'image/png' });
    await media.upload({ key: thumbnailKey, body: png, contentType: 'image/jpeg' });

    await media.delete(avatarKey);
    await media.delete(avatarKey);

    expect(media.get(avatarKey)).toBeNull();
    expect(media.get(thumbnailKey)?.contentType).toBe('image/jpeg');
    expect(media.size).toBe(1);
  });
});
