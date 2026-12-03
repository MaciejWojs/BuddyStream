import { describe, expect, it } from 'bun:test';

import { mediaKey } from '@/shared/media/mediaKey';
import { MediaStorageTest } from '@/shared/media/MediaStorageTest';

const png = new Uint8Array([1, 2, 3]);

describe('MediaStorage', () => {
  it('keeps an avatar and a stream object under different keys', async () => {
    const media = new MediaStorageTest();
    const avatarKey = mediaKey('avatars', 'user-1');
    const streamKey = mediaKey('streams', 'user-1');

    await media.upload({ key: avatarKey, body: png, contentType: 'image/png' });
    await media.upload({ key: streamKey, body: png, contentType: 'video/mp4' });

    expect(avatarKey).not.toBe(streamKey);
    expect(media.get(avatarKey)?.contentType).toBe('image/png');
    expect(media.get(streamKey)?.contentType).toBe('video/mp4');
  });

  it('deletes one object and ignores a missing key', async () => {
    const media = new MediaStorageTest();
    const avatarKey = mediaKey('avatars', 'user-1');
    const streamKey = mediaKey('streams', 'stream-1');
    await media.upload({ key: avatarKey, body: png, contentType: 'image/png' });
    await media.upload({ key: streamKey, body: png, contentType: 'video/mp4' });

    await media.delete(avatarKey);
    await media.delete(avatarKey);

    expect(media.get(avatarKey)).toBeNull();
    expect(media.get(streamKey)?.contentType).toBe('video/mp4');
    expect(media.size).toBe(1);
  });
});
