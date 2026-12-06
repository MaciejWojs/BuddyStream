import { S3Client, type S3Options } from 'bun';

import { IMediaStorage, type MediaUpload } from './IMediaStorage';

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
  write(key: string, body: Uint8Array, options?: { type?: string }): Promise<number>;
};

export class MediaStorageS3 implements IMediaStorage {
  constructor(private readonly bucket: MediaBucket) {}

  async delete(key: string) {
    await this.bucket.delete(key);
  }

  async upload(media: MediaUpload) {
    await this.bucket.write(media.key, new Uint8Array(media.body), { type: media.contentType });
  }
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
