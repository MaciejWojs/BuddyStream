import { describe, expect, it, spyOn } from 'bun:test';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type ExpiringStore, memoryExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';

import { appTest } from '../appTestContext';
import { openStreaming, userId } from './streamingClient';

const key = `"${crypto.randomUUID()}"`;
const evening = { description: 'Rozmowa', title: 'Wieczór' };

async function setup(store: ExpiringStore = memoryExpiringStore()) {
  const { events, repositories } = appTest();
  const app = createHttpApp(repositories, events, undefined, store);
  const { accessToken } = openStreaming();
  const signIn = async () => {
    const token = await accessToken(userId());
    return async (path: string, idempotencyKey?: string, body?: object, method = 'POST') =>
      app.request(`/api/v1${path}`, {
        body: body && JSON.stringify(body),
        headers: {
          cookie: `${APP_CONFIG.http.accessTokenCookie.name}=${token}`,
          ...(body && { 'content-type': 'application/json' }),
          ...(idempotencyKey && { 'idempotency-key': idempotencyKey })
        },
        method
      });
  };
  return { send: await signIn(), signIn };
}

const read = async (response: Response) => ({ body: await response.json(), status: response.status });

describe('Idempotency-Key', () => {
  it('answers a repeated request with the first response', async () => {
    const { send } = await setup();

    const first = await send('/channels', key);
    const second = await send('/channels', key);

    expect(first.headers.has('idempotency-replayed')).toBe(false);
    expect(second.headers.get('idempotency-replayed')).toBe('true');
    expect(second.headers.get('content-type')).toBe(first.headers.get('content-type'));
    const created = await read(first);
    expect(created.status).toBe(201);
    expect(await read(second)).toEqual(created);
  });

  it('repeats a response without a body', async () => {
    const { send } = await setup();
    const { id } = (await (await send('/channels')).json()) as { id: string };

    const responses = [await send(`/channels/${id}/ingest/key`, key), await send(`/channels/${id}/ingest/key`, key)];

    expect(responses.map(({ status }) => status)).toEqual([204, 204]);
    expect(responses[1]?.headers.get('idempotency-replayed')).toBe('true');
  });

  it('refuses a repetition while the first request is being processed', async () => {
    const store = memoryExpiringStore();
    const reached = Promise.withResolvers<void>();
    const gate = Promise.withResolvers<void>();
    const { send } = await setup({
      ...store,
      async set(...entry) {
        reached.resolve();
        await gate.promise;
        await store.set(...entry);
      }
    });

    const first = send('/channels', key);
    await reached.promise;
    expect(await read(await send('/channels', key))).toMatchObject({
      body: { code: 'idempotency.in_progress' },
      status: 409
    });

    gate.resolve();
    expect((await first).status).toBe(201);
    expect((await send('/channels', key)).status).toBe(201);
  });

  it('refuses the key of a different request', async () => {
    const { send } = await setup();
    const { id } = (await (await send('/channels')).json()) as { id: string };
    await send(`/channels/${id}/streams`, key, evening);

    const otherBody = await send(`/channels/${id}/streams`, key, { ...evening, title: 'Noc' });
    const otherPath = await send('/channels', key);

    expect(await read(otherBody)).toMatchObject({ body: { code: 'idempotency.key.reused' }, status: 422 });
    expect(otherPath.status).toBe(422);
  });

  it('keeps the keys of users apart', async () => {
    const { send, signIn } = await setup();
    const other = await signIn();

    const first = await read(await send('/channels', key));
    const second = await read(await other('/channels', key));

    expect(second.status).toBe(201);
    expect(second.body).not.toEqual(first.body);
  });

  it('processes a refused request again', async () => {
    const { send } = await setup();
    const { id } = (await (await send('/channels')).json()) as { id: string };
    await send(`/channels/${id}/streams`, undefined, evening);

    for (const _ of [1, 2]) {
      const response = await send(`/channels/${id}/streams`, key, evening);
      expect(response.status).toBe(409);
      expect(await response.json()).not.toMatchObject({ code: 'idempotency.in_progress' });
    }
  });

  it.each(['abc', crypto.randomUUID(), '"abc"', '""'])('refuses the key %s', async (invalid) => {
    const { send } = await setup();

    expect(await read(await send('/channels', invalid))).toMatchObject({
      body: { code: 'idempotency.key.invalid' },
      status: 400
    });
  });

  it('changes nothing without the header or with another method', async () => {
    const { send } = await setup();

    expect((await send('/channels')).status).toBe(201);
    expect((await send('/channels')).status).toBe(409);
    expect((await send('/users/me/channel', 'abc', undefined, 'GET')).status).toBe(200);
  });

  it('does not process the request when the keys cannot be checked', async () => {
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    const { send } = await setup({ ...memoryExpiringStore(), setIfAbsent: () => new Promise(() => {}) });

    const response = await send('/channels', key);
    logged.mockRestore();

    expect(await read(response)).toMatchObject({ body: { code: 'idempotency.unavailable' }, status: 503 });
    expect((await send('/channels')).status).toBe(201);
  });

  it('still answers when the response cannot be saved', async () => {
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    const { send } = await setup({
      ...memoryExpiringStore(),
      set: async () => {
        throw new Error('valkey is down');
      }
    });

    const response = await send('/channels', key);
    logged.mockRestore();

    expect(response.status).toBe(201);
  });
});
