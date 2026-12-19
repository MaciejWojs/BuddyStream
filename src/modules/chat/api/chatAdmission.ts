import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const LIMITS = APP_CONFIG.domain.limits.chat.per_second;
const KEY_TTL_SECONDS = 2;

export type ChatAction = keyof typeof LIMITS;

export type ChatAdmission = {
  allow(action: ChatAction, userId: string): Promise<boolean>;
};

type RateCounter = {
  expire(key: string, seconds: number): Promise<void>;
  get(key: string): Promise<string | null>;
  increment(key: string): Promise<number>;
};

type Bucket = {
  count: number;
  expiresAt: number;
};

export function chatAdmission(counter: RateCounter, now: () => number = Date.now): ChatAdmission {
  return {
    async allow(action, userId) {
      const at = now();
      const second = Math.floor(at / 1000);
      const key = `chat:rate:${action}:${userId}`;
      const currentKey = `${key}:${second}`;
      const previous = counted(await counter.get(`${key}:${second - 1}`));
      const current = await counter.increment(currentKey);
      if (current === 1) {
        await counter.expire(currentKey, KEY_TTL_SECONDS);
      }
      const elapsed = (at % 1000) / 1000;
      return previous * (1 - elapsed) + current <= LIMITS[action];
    }
  };
}

export function memoryRateCounter(now: () => number = Date.now): RateCounter {
  const buckets = new Map<string, Bucket>();
  return {
    async expire(key: string, seconds: number) {
      const current = read(buckets, key, now);
      if (!current) {
        return;
      }
      current.expiresAt = now() + seconds * 1000;
    },
    async get(key: string) {
      const current = read(buckets, key, now);
      return current ? String(current.count) : null;
    },
    async increment(key: string) {
      const current = read(buckets, key, now);
      const count = (current?.count ?? 0) + 1;
      buckets.set(key, {
        count,
        expiresAt: current?.expiresAt ?? now() + KEY_TTL_SECONDS * 1000
      });
      return count;
    }
  };
}

function counted(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) {
    return 0;
  }
  return Number(value);
}

function read(buckets: Map<string, Bucket>, key: string, now: () => number): Bucket | undefined {
  const at = now();
  for (const [storedKey, bucket] of buckets) {
    if (bucket.expiresAt <= at) {
      buckets.delete(storedKey);
    }
  }
  return buckets.get(key);
}
