import { IMediaStorage, type MediaUpload } from './IMediaStorage';

export class MediaStorageTest implements IMediaStorage {
  private readonly objects = new Map<string, MediaUpload>();

  async delete(key: string) {
    this.objects.delete(key);
  }

  get(key: string) {
    const media = this.objects.get(key);
    return media ? { ...media, body: new Uint8Array(media.body) } : null;
  }

  get size() {
    return this.objects.size;
  }

  async upload(media: MediaUpload) {
    this.objects.set(media.key, { ...media, body: new Uint8Array(media.body) });
  }
}
