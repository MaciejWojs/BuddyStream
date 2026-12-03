export type MediaUpload = {
  key: string;
  body: Uint8Array;
  contentType: string;
};

export interface IMediaStorage {
  delete(key: string): Promise<void>;
  upload(media: MediaUpload): Promise<void>;
}
