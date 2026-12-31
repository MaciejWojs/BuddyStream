import { describe, expect, it } from 'bun:test';

import { alertEvents, userEvents } from '@/infrastructure/sse/UserEvents';
import { broadcastAlerts } from '@/modules/alerts/api/alertBroadcast';
import { type WireAlertQueue } from '@/modules/alerts/api/wireAlertQueue';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { silentWav } from '../silentWav';

async function openAlerts(lang?: string) {
  const { events, users } = appTest();
  const ada = account('ada', 'ada@example.com');
  await users.save(ada);
  broadcastAlerts(events, alertEvents, userEvents, 'http://assets');
  const { accessToken, client, cookie } = openStreaming();
  const response = await client.api.v1.alerts[':username'].events.$get({ param: { username: 'Ada' }, query: { lang } });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  expect((await reader.read()).value).toBe(': ping\n\n');
  const session = cookie(await accessToken(ada.userId.value));
  return { ada, client, reader, session };
}

describe('/alerts/{username}', () => {
  it('is a page that only the studio can embed, and that runs only its own script', async () => {
    await appTest().users.save(account('ada', 'ada@example.com'));
    const response = await openStreaming().client.api.v1.alerts[':username'].$get({
      param: { username: 'ada' },
      query: {}
    });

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
    expect(statusCode(await alerts.$get({ param, query: {} }))).toBe(404);
    expect(statusCode(await alerts.events.$get({ param, query: {} }))).toBe(404);
  });

  it('gets the test alert of its streamer, until the instance stops', async () => {
    const { client, reader, session } = await openAlerts();
    const test = client.api.v1.users.me.alerts[':kind'].test;
    expect(statusCode(await test.$post({ ...session, param: { kind: 'follow' } }))).toBe(204);

    const [event, data] = (await reader.read()).value!.split('\n');
    expect(event).toBe('event: alert');
    expect(JSON.parse(data!.replace('data: ', ''))).toEqual({
      html: '<div class="alert"><p><strong>ada</strong> is now following</p></div>'
    });

    alertEvents.close();
    expect((await reader.read()).done).toBe(true);
  });

  it('translates only the messages that the streamer has not changed', async () => {
    const { client, reader, session } = await openAlerts('pl');
    const { alerts } = client.api.v1.users.me;
    const follow = { ...session, param: { kind: 'follow' as const } };
    await alerts[':kind'].test.$post(follow);
    expect((await reader.read()).value).toContain('</strong> obserwuje kanał');

    const read = async (lang: string) => {
      const settings = await (await alerts.$get({ ...session, query: { lang } })).json();
      return Array.isArray(settings) && settings[0]?.message;
    };
    // Saved in one language, it is still the default one.
    await alerts[':kind'].$put({ ...follow, json: { enabled: true, message: '{nick} obserwuje kanał', volume: 100 } });
    expect([await read('pl'), await read('en')]).toEqual(['{nick} obserwuje kanał', '{nick} is now following']);
    await alerts[':kind'].$put({ ...follow, json: { enabled: true, message: 'Cześć, {nick}!', volume: 100 } });
    expect(await read('en')).toBe('Cześć, {nick}!');
  });

  it('sends a test alert only for a signed-in user', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const forged = cookie(await accessToken(userId(), 'x'.repeat(32)));
    const test = client.api.v1.users.me.alerts[':kind'].test;
    expect(statusCode(await test.$post({ ...forged, param: { kind: 'follow' } }))).toBe(401);
  });
});

describe('/users/me/alerts', () => {
  async function setup() {
    const { ada, client, reader, session } = await openAlerts();
    const queue = appTest().repositories.alertQueue();
    const alerts = client.api.v1.users.me.alerts;
    return {
      change: (json: { enabled: boolean; message: string; volume: number }) =>
        alerts[':kind'].$put({ ...session, json, param: { kind: 'follow' } }),
      changeImage: (image: File) =>
        alerts[':kind'].image.$put({ ...session, form: { image }, param: { kind: 'follow' } }),
      changeSound: (sound: File) =>
        alerts[':kind'].sound.$put({ ...session, form: { sound }, param: { kind: 'follow' } }),
      list: async () => (await alerts.$get({ ...session, query: {} })).json(),
      reader,
      removeImage: () => alerts[':kind'].image.$delete({ ...session, param: { kind: 'follow' } }),
      removeSound: () => alerts[':kind'].sound.$delete({ ...session, param: { kind: 'follow' } }),
      test: async () => {
        // Without waiting until the previous one ends.
        const { playing } = await queue.find(ada.userId);
        await queue.end(ada.userId, playing?.id ?? '');
        return alerts[':kind'].test.$post({ ...session, param: { kind: 'follow' } });
      }
    };
  }

  it('starts with the default ones, without alerts about bans', async () => {
    const { list } = await setup();
    expect(await list()).toEqual([
      {
        enabled: true,
        image_key: null,
        kind: 'follow',
        message: '{nick} is now following',
        sound_key: null,
        volume: 100
      },
      {
        enabled: true,
        image_key: null,
        kind: 'moderator',
        message: '{nick} is now a moderator',
        sound_key: null,
        volume: 100
      },
      {
        enabled: false,
        image_key: null,
        kind: 'ban',
        message: '{nick} has been blocked from the chat',
        sound_key: null,
        volume: 100
      }
    ]);
  });

  it('changes what an alert says, and tests it also when it is turned off', async () => {
    const { change, list, reader, test } = await setup();
    expect(statusCode(await change({ enabled: false, message: ' Cześć, {nick}! ', volume: 100 }))).toBe(204);
    expect(await list()).toContainEqual({
      enabled: false,
      image_key: null,
      kind: 'follow',
      message: 'Cześć, {nick}!',
      sound_key: null,
      volume: 100
    });

    await test();
    expect((await reader.read()).value).toContain('Cześć, <strong>ada</strong>!');
  });

  it('shows the uploaded image until it is removed', async () => {
    const { changeImage, reader, removeImage, test } = await setup();
    const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    expect(statusCode(await changeImage(new File([gif], 'a.gif')))).toBe(202);
    const { target } = appTest().imageJobs[0]!;
    await appTest().finishImages();
    await test();
    expect((await reader.read()).value).toContain(`<img src=\\"http://assets/${target}-1024.webp\\" alt=\\"\\"/>`);

    expect(statusCode(await removeImage())).toBe(204);
    await test();
    expect((await reader.read()).value).not.toContain('<img');
  });

  it('plays the uploaded sound with its volume until it is removed', async () => {
    const { change, changeSound, reader, removeSound, test } = await setup();
    const changed = await changeSound(new File([silentWav(1)], 'a.wav'));
    const { sound_key } = (await changed.json()) as { sound_key: string };
    expect(statusCode(await change({ enabled: true, message: 'Cześć', volume: 500 }))).toBe(204);
    await test();
    const alert = (await reader.read()).value;
    expect(alert).toContain(`<audio src=\\"http://assets/${sound_key}\\"`);
    expect(alert).toContain('data-volume=\\"500\\"');

    expect(statusCode(await removeSound())).toBe(204);
    await test();
    expect((await reader.read()).value).not.toContain('<audio');
  });

  it.each([-1, 0.5, 501])('refuses the volume %p', async (volume) => {
    const { change } = await setup();
    expect(statusCode(await change({ enabled: true, message: 'Cześć', volume }))).toBe(422);
  });

  it.each(['  ', 'a\0b', 'x'.repeat(101)])('refuses the message %p', async (message) => {
    const { change } = await setup();
    const response = await change({ enabled: true, message, volume: 100 });
    expect(statusCode(response)).toBe(422);
    expect(await response.json()).toMatchObject({ code: 'alert.message.invalid' });
  });
});

describe('/users/me/alerts/queue', () => {
  it('shows one alert at a time, and lets the streamer skip it and clear the others', async () => {
    const { ada, client, reader, session } = await openAlerts();
    const studio: unknown[] = [];
    userEvents.subscribe(ada.userId.value, ({ data, type }) => studio.push([type, data]));
    const alerts = client.api.v1.users.me.alerts;
    const list = async () => {
      const response = await alerts.queue.$get(session);
      return (await response.json()) as WireAlertQueue;
    };
    const skip = (alertId: string) => alerts.queue[':alertId'].$delete({ ...session, param: { alertId } });
    expect(await list()).toEqual({ playing: null, waiting: [] });

    for (const kind of ['follow', 'moderator', 'ban', 'follow'] as const) {
      await alerts[':kind'].test.$post({ ...session, param: { kind } });
    }
    expect((await reader.read()).value).toContain('is now following');
    const { playing, waiting } = await list();
    expect(playing).toEqual({ id: expect.any(String), kind: 'follow', nick: 'ada' });
    expect(waiting.map(({ kind }) => kind)).toEqual(['moderator', 'ban', 'follow']);
    expect(studio.at(-1)).toEqual(['alert_queue', { playing, waiting }]);

    expect(statusCode(await skip(waiting[1]!.id))).toBe(204);
    expect(statusCode(await skip(playing!.id))).toBe(204);
    // A second click does not skip the next one.
    expect(statusCode(await skip(playing!.id))).toBe(204);
    expect((await reader.read()).value).toContain('event: alert_skipped');
    expect((await reader.read()).value).toContain('is now a moderator');
    expect(await list()).toEqual({ playing: waiting[0]!, waiting: [waiting[2]!] });

    expect(statusCode(await alerts.queue.$delete(session))).toBe(204);
    expect(await list()).toEqual({ playing: waiting[0]!, waiting: [] });
  });
});
