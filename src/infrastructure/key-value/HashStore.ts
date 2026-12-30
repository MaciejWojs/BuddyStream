import { type IKeyValueStore } from './IKeyValueStore';

export type HashStore = Pick<IKeyValueStore, 'deleteField' | 'expire' | 'getFields' | 'setField'>;

/** For a single instance without Valkey. */
export function memoryHashStore(): HashStore {
  const hashes = new Map<string, Map<string, string>>();
  return {
    async deleteField(key, field) {
      return hashes.get(key)?.delete(field) ?? false;
    },
    // Without Valkey a restart is what clears them.
    async expire() {},
    async getFields(key) {
      return Object.fromEntries(hashes.get(key) ?? []);
    },
    async setField(key, field, value) {
      hashes.set(key, (hashes.get(key) ?? new Map<string, string>()).set(field, value));
    }
  };
}
