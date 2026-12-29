import { type Context } from 'hono';
import { defineMiddleware } from 'hono/handler';
import { type StatusCode } from 'hono/utils/http-status';
import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type ExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { type ENV } from '@/shared/types/HonoENV';

const { processing_seconds, response_seconds, store_timeout_ms } = APP_CONFIG.http.idempotency;

/** Any version, as browsers create only v4. */
const keySchema = z.compile(z.uuid());

type Entry = {
  /** Of the request, as the same key must not be used for another one. */
  fingerprint: string;
  /** Missing while the first request is still being processed. */
  response?: { body: string; contentType: string | null; status: number };
};

const refusals = {
  'idempotency.in_progress': { message: 'The first request with this key is still being processed', status: 409 },
  'idempotency.key.invalid': { message: 'Idempotency-Key must be a UUID in double quotes', status: 400 },
  'idempotency.key.reused': { message: 'This key was used for a different request', status: 422 },
  'idempotency.unavailable': { message: 'Idempotency keys cannot be checked now', status: 503 }
} as const;

/**
 * Processes a `POST` with an `Idempotency-Key` once, and answers its repetitions with the first response. See
 * https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
 */
export function idempotency(store: ExpiringStore) {
  return defineMiddleware<ENV>(async (c, next) => {
    const header = c.req.header('idempotency-key');
    const userId = c.get('jwt-payload')?.sub;
    // The other methods set a value or remove something, so repeating them changes nothing more.
    if (c.req.method !== 'POST' || header === undefined || !userId) {
      return await next();
    }
    const id = /^"(.*)"$/.exec(header)?.[1];
    if (!keySchema.validate(id)) {
      return refuse(c, 'idempotency.key.invalid');
    }

    const key = `idempotency:${userId}:${id}`;
    const body = await c.req.text();
    const fingerprint = hash(`${c.req.path}\n${body}`);
    let first: Entry | null;
    try {
      first = await inTime(claim(store, key, fingerprint));
    } catch (error) {
      console.error('idempotency key not checked', error);
      return refuse(c, 'idempotency.unavailable');
    }
    if (first) {
      return repeat(c, first, fingerprint);
    }

    await next();
    try {
      await inTime(finish(store, key, fingerprint, c.res));
    } catch (error) {
      // The work is done, so the client still gets the answer.
      console.error('idempotency key not saved', error);
    }
  });
}

/** Returns what the first request with this key has left, or `null` when this is the first one. */
async function claim(store: ExpiringStore, key: string, fingerprint: string): Promise<Entry | null> {
  const entry: Entry = { fingerprint };
  const isFirst = await store.setIfAbsent(key, JSON.stringify(entry), processing_seconds);
  if (isFirst) {
    return null;
  }
  const saved = await store.get(key);
  // The first request has just failed. The client can try again.
  return saved ? (JSON.parse(saved) as Entry) : entry;
}

/** A refused or failed request leaves nothing, so that it can be sent again with the same key. */
async function finish(store: ExpiringStore, key: string, fingerprint: string, response: Response) {
  if (!response.ok) {
    await store.delete(key);
    return;
  }
  const body = await response.clone().text();
  const entry: Entry = {
    fingerprint,
    response: {
      body,
      contentType: response.headers.get('content-type'),
      status: response.status
    }
  };
  await store.set(key, JSON.stringify(entry), response_seconds);
}

function repeat(c: Context, { fingerprint, response }: Entry, repeated: string) {
  if (fingerprint !== repeated) {
    return refuse(c, 'idempotency.key.reused');
  }
  if (!response) {
    return refuse(c, 'idempotency.in_progress');
  }
  const { body, contentType, status } = response;
  c.header('Idempotency-Replayed', 'true');
  if (contentType) {
    c.header('Content-Type', contentType);
  }
  return c.newResponse(body || null, status as StatusCode);
}

function refuse(c: Context, code: keyof typeof refusals) {
  const { message, status } = refusals[code];
  return c.json({ code, message }, status);
}

function hash(text: string) {
  return new Bun.CryptoHasher('sha256').update(text).digest('hex');
}

async function inTime<T>(work: Promise<T>) {
  const { promise, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(() => reject(new Error('Key-value store timed out')), store_timeout_ms);
  try {
    return await Promise.race([work, promise]);
  } finally {
    clearTimeout(timer);
  }
}
