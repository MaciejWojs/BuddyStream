import { describe, expect, it } from 'bun:test';

import { MediaStorageS3 } from '@/shared/media/MediaStorageS3';

const png = new Uint8Array([1, 2, 3]);

describe('MediaStorageS3', () => {
  it('writes the bytes and content type under the given key', async () => {
    const writes: { key: string; body: Uint8Array; type?: string }[] = [];
    const storage = new MediaStorageS3({
      delete: async () => {},
      write: async (key, body, options) => {
        writes.push({ key, body, type: options?.type });
        return body.byteLength;
      }
    });

    await storage.upload({ key: 'avatars/user/file', body: png, contentType: 'image/png' });
    png[0] = 9;

    expect(writes).toEqual([{ key: 'avatars/user/file', body: new Uint8Array([1, 2, 3]), type: 'image/png' }]);
  });

  it('deletes the object at the given key', async () => {
    const deleted: string[] = [];
    const storage = new MediaStorageS3({
      delete: async (key) => {
        deleted.push(key);
      },
      write: async () => 0
    });

    await storage.delete('thumbnails/stream/file');

    expect(deleted).toEqual(['thumbnails/stream/file']);
  });
});
