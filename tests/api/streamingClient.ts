import { hc } from 'hono/client';
import { sign } from 'hono/jwt';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../appTestContext';

export const maxStreamTextLength = APP_CONFIG.database.limits.streams.max_title_length;

export function statusCode(response: { status: number }) {
  return response.status;
}

export function userId() {
  return new UserId().value;
}

export function openStreaming() {
  const { events, media, repositories } = appTest();
  const app = createHttpApp(repositories, events);
  const client = hc<typeof app>('http://localhost', { fetch: app.request });

  async function accessToken(userId: string, secret = EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET')) {
    const expiresAt = Math.floor(Date.now() / 1000) + APP_CONFIG.security.access_token_expires_in_minutes * 60;
    return sign({ exp: expiresAt, sub: userId }, secret, APP_CONFIG.security.jwt_algorithm);
  }

  function cookie(token: string) {
    return { cookie: { [APP_CONFIG.http.accessTokenCookie.name]: token } };
  }

  async function channel(token: string) {
    const created = await client.api.v1.channels.$post(cookie(token));
    if (created.status !== 201) {
      throw new Error('channel was not created');
    }
    return created.json();
  }

  async function stream(token: string, channelId: string, json: { description: string; title: string }) {
    const created = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      json,
      param: { channelId }
    });
    if (created.status !== 201) {
      throw new Error('stream was not created');
    }
    return created.json();
  }

  return { accessToken, channel, client, cookie, media, stream };
}
