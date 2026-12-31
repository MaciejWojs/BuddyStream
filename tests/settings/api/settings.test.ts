import { describe, expect, it } from 'bun:test';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

const defaults = { chatLarge: false, chatTimes: true, language: null, notifiesStreams: true };

async function setup() {
  const ada = account('ada', 'ada@example.com');
  await appTest().users.save(ada);
  const { accessToken, client, cookie } = openStreaming();
  const session = cookie(await accessToken(ada.userId.value));

  return {
    change: (json: { chatLarge?: boolean; language?: 'en' | 'pl' }) =>
      client.api.v1.users.me.settings.$patch({ ...session, json }),
    read: async () => {
      const response = await client.api.v1.auth.me.$get(session);
      if (response.status !== 200) {
        throw new Error('the user was not read');
      }
      return (await response.json()).settings;
    }
  };
}

describe('/users/me/settings', () => {
  it('has the defaults until the user changes something', async () => {
    const { read } = await setup();
    expect(await read()).toEqual(defaults);
  });

  it('changes only what was sent', async () => {
    const { change, read } = await setup();
    await change({ language: 'pl' });
    const response = await change({ chatLarge: true });

    const expected = { ...defaults, chatLarge: true, language: 'pl' };
    expect(statusCode(response)).toBe(200);
    expect(await response.json()).toEqual(expected as never);
    expect(await read()).toEqual(expected as never);
  });

  it('refuses a language that is not there', async () => {
    const { change, read } = await setup();
    expect(statusCode(await change({ language: 'de' as 'en' }))).toBe(422);
    expect(await read()).toEqual(defaults);
  });

  it('refuses a token signed with another secret', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const token = await accessToken(userId(), 'not-the-server-secret');
    const response = await client.api.v1.users.me.settings.$patch({ ...cookie(token), json: { chatLarge: true } });
    expect(statusCode(response)).toBe(401);
  });
});
