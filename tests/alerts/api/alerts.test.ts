import { describe, expect, it } from 'bun:test';

import { alertEvents } from '@/infrastructure/sse/UserEvents';
import { broadcastAlerts } from '@/modules/alerts/api/alertBroadcast';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

async function openAlerts() {
  const { events, users } = appTest();
  const ada = account('ada', 'ada@example.com');
  await users.save(ada);
  broadcastAlerts(events, alertEvents);
  const { accessToken, client, cookie } = openStreaming();
  const response = await client.api.v1.alerts[':username'].events.$get({ param: { username: 'Ada' } });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  expect((await reader.read()).value).toBe(': ping\n\n');
  const session = cookie(await accessToken(ada.userId.value));
  return { ada, client, reader, session };
}

describe('/alerts/{username}', () => {
  it('is a page that only the studio can embed, and that runs only its own script', async () => {
    await appTest().users.save(account('ada', 'ada@example.com'));
    const response = await openStreaming().client.api.v1.alerts[':username'].$get({ param: { username: 'ada' } });

    expect(response.headers.get('content-type')).toStartWith('text/html');
    const policy = response.headers.get('content-security-policy')!;
    expect(policy).toContain('frame-ancestors http://localhost:3001');
    expect(response.headers.has('x-frame-options')).toBe(false);
    const nonce = policy.match(/'nonce-([^']+)'/)![1]!;
    expect(await response.text()).toContain(`<script nonce="${nonce}">`);
  });

  it('does not exist for an unknown user', async () => {
    const alerts = openStreaming().client.api.v1.alerts[':username'];
    const param = { username: 'nobody' };
    expect(statusCode(await alerts.$get({ param }))).toBe(404);
    expect(statusCode(await alerts.events.$get({ param }))).toBe(404);
  });

  it('gets the test alert of its streamer, until the instance stops', async () => {
    const { client, reader, session } = await openAlerts();
    const test = client.api.v1.users.me.alerts[':kind'].test;
    expect(statusCode(await test.$post({ ...session, param: { kind: 'follow' } }))).toBe(204);

    const [event, data] = (await reader.read()).value!.split('\n');
    expect(event).toBe('event: alert');
    expect(JSON.parse(data!.replace('data: ', ''))).toEqual({
      html: '<p class="alert"><strong>ada</strong> obserwuje kanał</p>'
    });

    alertEvents.close();
    expect((await reader.read()).done).toBe(true);
  });

  it('sends a test alert only for a signed-in user', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const forged = cookie(await accessToken(userId(), 'x'.repeat(32)));
    const test = client.api.v1.users.me.alerts[':kind'].test;
    expect(statusCode(await test.$post({ ...forged, param: { kind: 'follow' } }))).toBe(401);
  });
});
