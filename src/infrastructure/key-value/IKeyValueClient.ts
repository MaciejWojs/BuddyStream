export type KeyValueMessageHandler = (message: string, channel: string) => void;

export interface IKeyValueClient {
  close(): void;
  decr(key: string): Promise<number>;
  del(...keys: string[]): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  get(key: string): Promise<string | null>;
  hdel(key: string, field: string): Promise<number>;
  hgetall(key: string): Promise<Record<string, string>>;
  hset(key: string, field: string, value: string): Promise<number>;
  incr(key: string): Promise<number>;
  publish(channel: string, message: string): Promise<number>;
  set(key: string, value: string, ...options: string[]): Promise<string | null>;
  subscribe(channel: string, listener: KeyValueMessageHandler): Promise<number>;
  unsubscribe(channel: string): Promise<void>;
}
