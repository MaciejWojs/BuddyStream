import { S3Client, type S3File, type S3Options } from 'bun';

import { type IMediaStorage } from './IMediaStorage';

export type MediaStorageS3Config = {
  accessKeyId: string;
  bucket: string;
  region: string;
  secretAccessKey: string;
  endpoint?: string;
  sessionToken?: string;
};

type MediaBucket = {
  delete(key: string): Promise<void>;
  file(path: string, options?: { type?: string }): S3File;
};

export class MediaStorageS3 implements IMediaStorage {
  constructor(private readonly bucket: MediaBucket) {}

  async delete(key: string) {
    await this.bucket.delete(key);
  }

  async upload(write: (file: (key: string) => S3File) => Promise<void>) {
    await write((key) => this.bucket.file(key, { type: objectType(key) }));
  }
}

function objectType(key: string) {
  if (key.endsWith('.flac')) {
    return 'audio/flac';
  }
  if (key.endsWith('.mp3')) {
    return 'audio/mpeg';
  }
  if (key.endsWith('.wav')) {
    return 'audio/wav';
  }
  if (key.endsWith('.png')) {
    return 'image/png';
  }
  if (key.endsWith('.webp')) {
    return 'image/webp';
  }
  if (key.endsWith('.gif')) {
    return 'image/gif';
  }
  return 'application/octet-stream';
}

export function createMediaStorageS3(config: MediaStorageS3Config) {
  return new MediaStorageS3(new S3Client(s3Options(config)));
}

function s3Options(config: MediaStorageS3Config): S3Options {
  return {
    accessKeyId: config.accessKeyId,
    bucket: config.bucket,
    region: config.region,
    secretAccessKey: config.secretAccessKey,
    ...(config.endpoint ? { endpoint: config.endpoint } : {}),
    ...(config.sessionToken ? { sessionToken: config.sessionToken } : {})
  };
}
