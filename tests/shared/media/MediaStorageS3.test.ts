import { describe, expect, it } from 'bun:test';

import type { S3File } from 'bun';

import { MediaStorageS3 } from '@/shared/media/MediaStorageS3';

describe('MediaStorageS3', () => {
  it('opens the key on the bucket client and sets the type from the extension', async () => {
    const opened: { path: string; type?: string }[] = [];
    const storage = new MediaStorageS3({
      delete: async () => {},
      file: (path, options) => {
        opened.push({ path, type: options?.type });
        return {} as S3File;
      }
    });

    await storage.upload(async (file) => {
      file('avatars/user/file.png');
      file('avatars/user/file.webp');
      file('alerts/user/file.gif');
      file('alerts/user/file.mp3');
      file('alerts/user/file.wav');
      file('alerts/user/file.flac');
    });

    expect(opened).toEqual([
      { path: 'avatars/user/file.png', type: 'image/png' },
      { path: 'avatars/user/file.webp', type: 'image/webp' },
      { path: 'alerts/user/file.gif', type: 'image/gif' },
      { path: 'alerts/user/file.mp3', type: 'audio/mpeg' },
      { path: 'alerts/user/file.wav', type: 'audio/wav' },
      { path: 'alerts/user/file.flac', type: 'audio/flac' }
    ]);
  });

  it('deletes the given key', async () => {
    const deleted: string[] = [];
    const storage = new MediaStorageS3({
      delete: async (key) => {
        deleted.push(key);
      },
      file: () => ({}) as S3File
    });

    await storage.delete('thumbnails/stream/file.png');

    expect(deleted).toEqual(['thumbnails/stream/file.png']);
  });
});
