import { describe, expect, it } from 'bun:test';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { loginBodySchema } from '@/modules/auth/api/schemas/auth.requests.schema';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';

import { appTest } from '../../appTestContext';

const email = 'ada@example.com';
const strong = 'Zielony-Kajak-77!';
/** As long as a password may be, without outer spaces. */
const longest = strong.padEnd(64, 'Kajak-77!');

const passes = (body: { email: string; password: string }) => loginBodySchema.safeParse(body);

describe('credentials in a request', () => {
  it('counts the length of a password without outer spaces', () => {
    expect(passes({ email, password: `${longest} ` }).data?.password).toBe(longest);
    expect(passes({ email, password: `${longest}x` }).success).toBe(false);
    expect(passes({ email, password: `${'a'.repeat(13)} ` }).success).toBe(false);
  });

  it('checks an email without outer spaces', () => {
    expect(passes({ email: ` ${email} `, password: strong }).data?.email).toBe(email);
    expect(passes({ email: ' ada@ ', password: strong }).success).toBe(false);
  });

  it('signs in with the same padded values that were registered', async () => {
    const { repositories } = appTest();
    await new AuthorizationSeed(repositories).execute();
    const app = createHttpApp(repositories);
    const post = (path: string, body: object) =>
      app.request(`/api/v1/auth/${path}`, {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
        method: 'POST'
      });

    const registered = await post('register', { email: ` ${email}`, password: `${longest} `, username: 'ada' });
    const padded = await post('login', { email: `${email} `, password: ` ${longest} ` });
    const trimmed = await post('login', { email, password: longest });

    expect([registered.status, padded.status, trimmed.status]).toEqual([200, 200, 200]);
  });
});
