import { describe, expect, it } from 'bun:test';

import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';

import { openStreaming, statusCode } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { liveMessage } from '../../chat/application/fixtures';

/** `ada` streams, `bob` writes in the chat. */
async function setup() {
  await new AuthorizationSeed(appTest().repositories).execute();
  const context = await liveMessage();
  const { accessToken, client, cookie } = openStreaming();
  const session = cookie(await accessToken(context.owner.userId.value));
  const { moderators } = client.api.v1.users.me;
  return {
    ...context,
    add: (username: string) => moderators.$post({ ...session, json: { username } }),
    list: async () => (await moderators.$get(session)).json(),
    remove: (userId: string) => moderators[':userId'].$delete({ ...session, param: { userId } })
  };
}

describe('/users/me/moderators', () => {
  it('adds a moderator, who can then moderate, and removes them', async () => {
    const { add, author, list, remove, stream, useCases } = await setup();
    const bob = { avatar_key: null, avatar_placeholder: null, id: author.userId.value, username: 'bob' };
    const listBlocks = () => useCases.chat.listChatBlocks().execute(stream.channelId, author.userId);
    expect(await list()).toEqual([]);
    await expect(listBlocks()).rejects.toMatchObject({ code: 'permission.denied' });

    const added = await add('bob');
    expect(statusCode(added)).toBe(201);
    expect(await added.json()).toEqual(bob);
    expect(await list()).toEqual([bob]);
    expect(await listBlocks()).toEqual([]);

    expect(statusCode(await remove(author.userId.value))).toBe(204);
    expect(await list()).toEqual([]);
    await expect(listBlocks()).rejects.toMatchObject({ code: 'permission.denied' });
  });

  it('refuses an unknown user, the streamer and somebody added before', async () => {
    const { add, author, remove } = await setup();
    const refusal = async (response: { json: () => Promise<unknown>; status: number }) => [
      response.status,
      ((await response.json()) as { code: string }).code
    ];

    expect(await refusal(await add('nobody'))).toEqual([404, 'role.assignment.user_not_found']);
    expect(await refusal(await add('ada'))).toEqual([409, 'role.streamer.self']);
    expect(await refusal(await remove(author.userId.value))).toEqual([404, 'role.assignment.not_found']);

    await add('bob');
    expect(await refusal(await add('bob'))).toEqual([409, 'role.assignment.already_exists']);
  });
});
