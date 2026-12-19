import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { type IMediaStorage, type MediaFile } from '@/shared/media/IMediaStorage';

export class MediaStorageTest implements IMediaStorage {
  private readonly opened = new Set<string>();

  private readonly root = join(tmpdir(), `platforma-media-${crypto.randomUUID()}`);

  close() {
    rmSync(this.root, { force: true, recursive: true });
  }

  async delete(key: string) {
    this.opened.delete(key);
    rmSync(join(this.root, key), { force: true });
  }

  get(key: string) {
    const path = join(this.root, key);
    if (!existsSync(path)) {
      return null;
    }
    return new Uint8Array(readFileSync(path));
  }

  get size() {
    let count = 0;
    for (const key of this.opened) {
      if (existsSync(join(this.root, key))) {
        count += 1;
      }
    }
    return count;
  }

  async upload(write: (file: (key: string) => MediaFile) => Promise<void>) {
    await write((key) => {
      const path = join(this.root, key);
      mkdirSync(dirname(path), { recursive: true });
      this.opened.add(key);
      return Bun.file(path);
    });
  }
}
