import { describe, expect, it } from 'bun:test';

import { appTest } from '../appTestContext';
import { account } from '../authorization/application/fixtures';
import { openStreaming, userId } from './streamingClient';

/** A channel of a signed-in owner and a viewer to block. Nothing is live. */
async function channelWithViewer() {
  const api = openStreaming();
  const owner = account('ada', 'ada@example.com');
  const viewer = account('bob', 'bob@example.com');
  await appTest().repositories.userRepository().save(owner);
  await appTest().repositories.userRepository().save(viewer);
  const ownerId = owner.userId.value;
  const ownerToken = await api.accessToken(ownerId);
  const { id: channelId } = await api.channel(ownerToken);
  const routes = api.client.api.v1.channels[':channelId']['chat-blocks'];
  const block = (token: string, seconds: number, target = viewer.userId.value) =>
    routes[':userId'].$put({ ...api.cookie(token), json: { seconds }, param: { channelId, userId: target } });
  const unblock = (token: string, target = viewer.userId.value) =>
    routes[':userId'].$delete({ ...api.cookie(token), param: { channelId, userId: target } });
  const list = (token: string, id = channelId) => routes.$get({ ...api.cookie(token), param: { channelId: id } });
  return { ...api, block, channelId, list, ownerId, ownerToken, unblock, viewer };
}

describe('chat blocks HTTP API', () => {
  it('lets the owner block, list and unblock while the channel is offline', async () => {
    const { block, list, ownerId, ownerToken, unblock, viewer } = await channelWithViewer();

    const blocked = await block(ownerToken, 600);
    expect(blocked.status).toBe(200);
    const body = (await blocked.json()) as { blockedBy: string; expiresAt: string; userId: string };
    expect(body).toEqual(expect.objectContaining({ blockedBy: ownerId, userId: viewer.userId.value }));
    expect(Date.parse(body.expiresAt) - Date.now()).toBeGreaterThan(590_000);

    const listed = await list(ownerToken);
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual({ blocks: [expect.objectContaining({ userId: viewer.userId.value })] });

    expect((await unblock(ownerToken)).status).toBe(204);
    expect(await (await list(ownerToken)).json()).toEqual({ blocks: [] });
    // Lifting a block that is gone still succeeds.
    expect((await unblock(ownerToken)).status).toBe(204);
  });

  it('answers 403 to a user without chat.block', async () => {
    const { accessToken, block, list, unblock, viewer } = await channelWithViewer();
    const token = await accessToken(viewer.userId.value);

    for (const response of [await block(token, 600), await unblock(token), await list(token)]) {
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual(expect.objectContaining({ code: 'permission.denied' }));
    }
  });

  it('answers 409 when the owner tries to block themselves', async () => {
    const { block, ownerId, ownerToken } = await channelWithViewer();

    const response = await block(ownerToken, 600, ownerId);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual(expect.objectContaining({ code: 'chat.block.protected' }));
  });

  it('answers 422 to a length outside 10 s to 14 days', async () => {
    const { block, ownerToken } = await channelWithViewer();

    const response = await block(ownerToken, 5);

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual(expect.objectContaining({ code: 'chat.block.duration.invalid' }));
  });

  it('answers 404 to a channel or user that does not exist', async () => {
    const { block, list, ownerToken } = await channelWithViewer();

    const channel = await list(ownerToken, userId());
    expect(channel.status).toBe(404);
    expect(await channel.json()).toEqual(expect.objectContaining({ code: 'chat.channel.not_found' }));

    const user = await block(ownerToken, 600, userId());
    expect(user.status).toBe(404);
    expect(await user.json()).toEqual(expect.objectContaining({ code: 'chat.user.not_found' }));
  });

  it('answers 401 to an access token signed with another secret', async () => {
    const { accessToken, list, ownerId } = await channelWithViewer();

    const response = await list(await accessToken(ownerId, 'not-the-server-secret'));

    expect(response.status).toBe(401);
  });
});
