import type { BunFile, S3File } from 'bun';

export type MediaFile = BunFile | S3File;

export interface IMediaStorage {
  delete(key: string): Promise<void>;
  upload(write: (file: (key: string) => MediaFile) => Promise<void>): Promise<void>;
}
