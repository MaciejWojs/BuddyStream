import { type IKeyValueStore } from './IKeyValueStore';

export type ExpiringStore = Pick<IKeyValueStore, 'delete' | 'get' | 'set' | 'setIfAbsent'>;

/** For a single instance without Valkey. */
export function memoryExpiringStore(): ExpiringStore {
  const entries = new Map<string, { expiresAt: number; value: string }>();
  const write = (key: string, value: string, ttlSeconds = Number.POSITIVE_INFINITY) => {
    const at = Date.now();
    for (const [stored, { expiresAt }] of entries) {
      if (expiresAt <= at) {
        entries.delete(stored);
      }
    }
    entries.set(key, { expiresAt: at + ttlSeconds * 1000, value });
  };
  const read = (key: string) => {
    const entry = entries.get(key);
    return entry && entry.expiresAt > Date.now() ? entry.value : null;
  };
  return {
    async delete(key) {
      entries.delete(key);
    },
    async get(key) {
      return read(key);
    },
    async set(key, value, ttlSeconds) {
      write(key, value, ttlSeconds);
    },
    async setIfAbsent(key, value, ttlSeconds) {
      if (read(key) !== null) {
        return false;
      }
      write(key, value, ttlSeconds);
      return true;
    }
  };
}
