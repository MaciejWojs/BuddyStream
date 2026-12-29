import { describe, expect, it, spyOn } from 'bun:test';

import { RefreshTokenHash } from '@/modules/auth/domain/value-objects/RefreshTokenHash';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { openStreaming, statusCode } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';

const secret = 'Bardzo-Dlugie-Haslo-7391!';

/** `root` is an administrator, `ada` has an account like everybody. */
async function setup() {
  const context = appTest();
  const { assignGlobalRole, events, loginUser, registerUser, repositories } = context;
  await new AuthorizationSeed(repositories).execute();
  const password = await Password.create(secret);
  const register = (name: string) =>
    registerUser.execute(new Email(`${name}@example.com`), password, new Username(name));
  const [ada, root] = [await register('ada'), await register('owner')];
  const admin = await repositories.globalRoleRepository().findByName('admin');
  await assignGlobalRole.execute(root.userId, admin!.id);

  const endedSessions: string[] = [];
  events.on('auth.session.ended', ({ sessionId }) => {
    endedSessions.push(sessionId.value);
  });
  const { accessToken, client, cookie } = openStreaming();
  const { blocked } = client.api.v1.users;
  const session = async (user: User) => cookie(await accessToken(user.userId.value));
  return {
    ...context,
    ada,
    block: async (actor: User, username: string) => blocked.$post({ ...(await session(actor)), json: { username } }),
    endedSessions,
    list: async (actor: User) => blocked.$get(await session(actor)),
    login: () => loginUser.execute(new Email('ada@example.com'), secret),
    root,
    unblock: async (actor: User, user: User) =>
      blocked[':userId'].$delete({ ...(await session(actor)), param: { userId: user.userId.value } })
  };
}

describe('/users/blocked', () => {
  it('signs the user out everywhere until the account is unblocked', async () => {
    const { ada, block, endedSessions, list, login, regenerate, root, unblock } = await setup();
    const sessions = [await login(), await login()];

    expect(statusCode(await block(root, 'ada'))).toBe(200);

    expect(endedSessions).toHaveLength(2);
    for (const { refreshToken } of sessions) {
      await expect(regenerate.execute(RefreshTokenHash.create(refreshToken))).rejects.toMatchObject({
        code: 'auth.refresh_token.invalid'
      });
    }
    await expect(login()).rejects.toMatchObject({ code: 'auth.account.blocked' });
    expect(await (await list(root)).json()).toMatchObject([{ username: 'ada' }]);

    expect(statusCode(await unblock(root, ada))).toBe(204);
    expect(await (await list(root)).json()).toEqual([]);
    expect(await login()).toHaveProperty('accessToken');
  });

  it('refuses a session that a login under way has left', async () => {
    const { ada, block, login, regenerate, root, users } = await setup();
    await block(root, 'ada');
    const blocked = await users.findById(ada.userId);
    await users.save(blocked!.unblock());
    const { refreshToken } = await login();
    await users.save(blocked!);

    await expect(regenerate.execute(RefreshTokenHash.create(refreshToken))).rejects.toMatchObject({
      code: 'auth.refresh_token.invalid'
    });
  });

  it('says that the account is blocked only to somebody who knows the password', async () => {
    const { block, loginUser, root } = await setup();
    await block(root, 'ada');

    await expect(loginUser.execute(new Email('ada@example.com'), 'wrong')).rejects.toMatchObject({
      code: 'auth.invalid_credentials'
    });
  });

  it('takes the user off the air, also when IVS failed the first time', async () => {
    const { ada, block, channels, createChannel, createStream, root, streams, video } = await setup();
    const { id: channelId, ivs } = await createChannel.execute(ada.userId);
    const stream = await createStream.execute(
      ada.userId,
      channelId,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );
    await streams.change(stream.id, (current) => current.markLive(new Date(), new IvsStreamId('st-1')));
    spyOn(console, 'error').mockImplementation(() => {});
    spyOn(video, 'replaceStreamKey').mockRejectedValueOnce(new Error('IVS is down'));

    expect(statusCode(await block(root, 'ada'))).toBe(500);
    expect(statusCode(await block(root, 'ada'))).toBe(200);

    expect((await streams.findById(stream.id))?.status.value).toBe('ended');
    expect((await channels.findById(channelId))?.ivs?.encryptedStreamKey).not.toEqual(ivs!.encryptedStreamKey);
  });

  it('is only for administrators and does not work on them', async () => {
    const { ada, block, list, root, unblock } = await setup();

    expect(statusCode(await block(ada, 'owner'))).toBe(403);
    expect(statusCode(await list(ada))).toBe(403);
    expect(statusCode(await unblock(ada, ada))).toBe(403);
    expect(statusCode(await block(root, 'nobody'))).toBe(404);

    const response = await block(root, 'owner');
    expect(statusCode(response)).toBe(409);
    expect(await response.json()).toMatchObject({ code: 'user.block.protected' });
  });
});
