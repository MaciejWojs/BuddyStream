import { type KeyValueMessageHandler } from './IKeyValueClient';

export interface IKeyValueStore {
  close(): void;
  decrement(key: string): Promise<number>;
  delete(key: string): Promise<void>;
  expire(key: string, ttlSeconds: number): Promise<void>;
  get(key: string): Promise<string | null>;
  increment(key: string): Promise<number>;
  onReady(listener: () => void): void;
  publish(channel: string, message: string): Promise<void>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  setIfAbsent(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  subscribe(channel: string, handler: KeyValueMessageHandler): Promise<void>;
  unsubscribe(channel: string): Promise<void>;
}
