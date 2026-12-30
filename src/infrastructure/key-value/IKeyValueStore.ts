import { type KeyValueMessageHandler } from './IKeyValueClient';

export interface IKeyValueStore {
  close(): void;
  decrement(key: string): Promise<number>;
  delete(key: string): Promise<void>;
  /** False when there was no such field. */
  deleteField(key: string, field: string): Promise<boolean>;
  expire(key: string, ttlSeconds: number): Promise<void>;
  get(key: string): Promise<string | null>;
  /** Empty when there is no such key. */
  getFields(key: string): Promise<Record<string, string>>;
  increment(key: string): Promise<number>;
  publish(channel: string, message: string): Promise<void>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  setField(key: string, field: string, value: string): Promise<void>;
  setIfAbsent(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  subscribe(channel: string, handler: KeyValueMessageHandler): Promise<void>;
  unsubscribe(channel: string): Promise<void>;
}
