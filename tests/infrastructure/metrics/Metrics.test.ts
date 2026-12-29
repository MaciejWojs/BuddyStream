import { describe, expect, it, spyOn } from 'bun:test';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { Metrics } from '@/infrastructure/metrics/Metrics';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';

import { openStreaming, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { KeyValueClientTest } from '../key-value/KeyValueClientTest';

async function read(metrics: Metrics) {
  const response = await metrics.routes().request('/metrics');
  return (await response.text()).split('\n');
}

async function requests(metrics: Metrics) {
  const lines = await read(metrics);
  return lines.filter((line) => line.startsWith('http_request_duration_seconds_count'));
}

describe('Metrics', () => {
  it('counts requests by the pattern of the route, so that ids do not multiply the series', async () => {
    const { events, repositories } = appTest();
    const metrics = new Metrics();
    const app = createHttpApp(repositories, events, undefined, undefined, metrics);
    const { accessToken } = openStreaming();
    const headers = { cookie: `accessToken=${await accessToken(userId())}` };

    await app.request(`/api/v1/streams/${userId()}`, { headers });
    await app.request(`/api/v1/streams/${userId()}`, { headers });
    await app.request('/api/v1/nothing/here');

    expect(await requests(metrics)).toEqual([
      'http_request_duration_seconds_count{method="GET",route="/api/v1/streams/:streamId",status="404",ok="false"} 2',
      'http_request_duration_seconds_count{method="GET",route="/api/v1/*",status="404",ok="false"} 1'
    ]);
  });

  it('counts a failure as 500', async () => {
    const { events, repositories } = appTest();
    const metrics = new Metrics();
    const system = { readiness: () => Promise.reject(new Error('bug')) };
    const app = createHttpApp(repositories, events, system as never, undefined, metrics);
    const logged = spyOn(console, 'error').mockImplementation(() => {});

    await app.request('/api/v1/system/health/ready');
    logged.mockRestore();

    expect(await requests(metrics)).toEqual([
      'http_request_duration_seconds_count{method="GET",route="/api/v1/system/health/ready",status="500",ok="false"} 1'
    ]);
  });

  it('does not put the metrics on the public port', async () => {
    const { events, repositories } = appTest();
    const app = createHttpApp(repositories, events);

    expect((await app.request('/api/v1/metrics')).status).toBe(404);
    expect((await app.request('/metrics')).status).toBe(404);
  });

  it('reads a gauge when it is asked', async () => {
    const metrics = new Metrics();
    let open = 1;
    metrics.gauge('chat_connections', 'Open Socket.IO connections', () => open);
    open = 3;

    expect(await read(metrics)).toContain('chat_connections 3');
  });

  it('counts chat commands by their result', async () => {
    const metrics = new Metrics();
    metrics.socketCommandHandled('chat:send', 'ok', 20);
    metrics.socketCommandHandled('chat:send', 'chat.rate_limited', 1);

    const lines = await read(metrics);

    expect(lines).toContain('socket_command_duration_seconds_sum{code="ok",event="chat:send"} 0.02');
    expect(lines).toContain('socket_command_duration_seconds_count{code="chat.rate_limited",event="chat:send"} 1');
  });

  it('measures an event on the instance that published it and on the others', async () => {
    const client = KeyValueClientTest.create();
    const instance = async (origin: string) => {
      const metrics = new Metrics();
      const events = new DomainEvents((...delivery) => metrics.eventDelivered(...delivery));
      events.onEveryInstance('auth.session.ended', () => {});
      await events.join(new KeyValueStore(client, client), origin);
      return { events, metrics };
    };
    const [first, second] = [await instance('first'), await instance('second')];

    await first.events.publish('auth.session.ended', { sessionId: new RefreshTokenId() });
    await Bun.sleep(1);

    const count = (source: string) =>
      `domain_event_delivery_seconds_count{event="auth.session.ended",source="${source}"} 1`;
    expect(await read(first.metrics)).toContain(count('this_instance'));
    expect(await read(second.metrics)).toContain(count('other_instance'));
    expect((await read(first.metrics)).filter((line) => line.includes('other_instance'))).toEqual([]);
  });
});
