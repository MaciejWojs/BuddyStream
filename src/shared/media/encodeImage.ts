import { fileTypeFromBlob, fileTypeFromBuffer } from 'file-type';

import { type IMediaStorage } from './IMediaStorage';

export type ImageSource = Blob | Uint8Array;

export function imageObjectKey(key: string, type: 'png' | 'webp') {
  return `${key}.${type}`;
}

export async function isImage(source: ImageSource) {
  const detected = source instanceof Blob ? await fileTypeFromBlob(source) : await fileTypeFromBuffer(source);
  return detected?.mime.startsWith('image/') ?? false;
}

export async function storeImage(image: Bun.Image, storage: IMediaStorage, key: string) {
  const png = imageObjectKey(key, 'png');
  const webp = imageObjectKey(key, 'webp');
  try {
    await storage.upload(async (file) => {
      await image.png().write(file(png));
      await image.webp().write(file(webp));
    });
  } catch (error) {
    await storage.delete(png);
    await storage.delete(webp);
    throw error;
  }
}
