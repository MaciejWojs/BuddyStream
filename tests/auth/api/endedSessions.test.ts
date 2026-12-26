import { describe, expect, it } from 'bun:test';

import { randomUUIDv7 } from 'bun';
import { sign } from 'hono/jwt';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { endedSessions } from '@/shared/api/endedSessions';

import { openStreaming, statusCode } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

describe('an access token', () => {
  it('stops working together with its session, before it expires', async () => {
    const user = account('ada', 'ada@example.com');
    await appTest().users.save(user);
    const { client, cookie } = openStreaming();
    const [ended, open] = [randomUUIDv7(), randomUUIDv7()];
    const me = async (sid: string) => {
      const claims = { exp: Math.floor(Date.now() / 1000) + 60, sid, sub: user.userId.value };
      const secret = EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET');
      return statusCode(
        await client.api.v1.auth.me.$get(cookie(await sign(claims, secret, APP_CONFIG.security.jwt_algorithm)))
      );
    };
    expect(await me(ended)).toBe(200);

    endedSessions.add(ended);

    expect(await me(ended)).toBe(401);
    expect(await me(open)).toBe(200);
  });
});
