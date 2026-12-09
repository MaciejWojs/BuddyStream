export type KeyValueMessageHandler = (message: string, channel: string) => void;

export interface IKeyValueClient {
  close(): void;
  decr(key: string): Promise<number>;
  del(...keys: string[]): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  get(key: string): Promise<string | null>;
  incr(key: string): Promise<number>;
  onClose(listener: () => void): void;
  onConnect(listener: () => void): void;
  publish(channel: string, message: string): Promise<number>;
  set(key: string, value: string, ...options: string[]): Promise<string | null>;
  subscribe(channel: string, listener: KeyValueMessageHandler): Promise<number>;
  unsubscribe(channel: string): Promise<void>;
}
