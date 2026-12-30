import { type S3Client } from 'bun';

/** A bucket where every key has the same content. It remembers what was written and deleted. */
export function bucketOf(content: Uint8Array) {
  const deleted: string[] = [];
  const written = new Map<string, Uint8Array>();
  const bucket = {
    delete: async (key: string) => void deleted.push(key),
    file: () => ({ bytes: async () => content }),
    write: async (key: string, file: Uint8Array) => written.set(key, file).size
  } as unknown as Pick<S3Client, 'delete' | 'file' | 'write'>;
  return { bucket, deleted, written };
}
