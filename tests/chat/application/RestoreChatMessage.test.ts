import { describe, expect, it } from 'bun:test';

import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole, permission, streamerRole } from '../../authorization/application/fixtures';
import { liveMessage } from './fixtures';

async function deletedMessage() {
  const context = await liveMessage();
  await context.removeChatMessage.execute(context.sent.id, context.owner.userId);
  return context;
}

/** A moderator of the channel of `owner`, whose role holds only the given permission. */
async function moderatorWith(code: string, context: Awaited<ReturnType<typeof liveMessage>>) {
  const { assignStreamerRole, grantStreamerRolePermission, owner, repositories } = context;
  const user = account('mod', 'mod@example.com');
  const role = streamerRole('moderator', 'moderator');
  const granted = permission(code);
  await repositories.userRepository().save(user);
  await repositories.streamerRoleRepository().save(role);
  await repositories.permissionRepository().save(granted);
  await grantStreamerRolePermission.execute(role.id, granted.id);
  await assignStreamerRole.execute(owner.userId, user.userId, role.id);
  return user;
}

describe('RestoreChatMessage', () => {
  it('brings the message back to the chat and logs who did it', async () => {
    const context = await deletedMessage();
    const { messageEvents, messages, owner, restoreChatMessage, sent, stream } = context;
    expect(await messages.findRecentByStream(stream.id, 10)).toEqual([]);

    const restored = await restoreChatMessage.execute(sent.id, owner.userId, stream.id);

    expect(restored.changed).toBe(true);
    expect(restored.message.deletedAt).toBeNull();
    const [visible] = await messages.findRecentByStream(stream.id, 10);
    expect(visible?.body.value).toBe('Pierwsza');
    expect(visible?.createdAt).toEqual(sent.createdAt);
    expect(messageEvents.map(({ actor_id, payload }) => ({ actor_id, payload }))).toEqual([
      { actor_id: owner.userId.value, payload: { type: 'deleted' } },
      { actor_id: owner.userId.value, payload: { type: 'restored' } }
    ]);
  });

  it('is open to a moderator of that streamer who holds chat.restore', async () => {
    const context = await deletedMessage();
    const moderator = await moderatorWith('chat.restore', context);

    const restored = await context.restoreChatMessage.execute(context.sent.id, moderator.userId);

    expect(restored.changed).toBe(true);
  });

  it('is open to an admin who holds chat.restore', async () => {
    const context = await deletedMessage();
    const { assignGlobalRole, grantGlobalRolePermission, repositories, restoreChatMessage, sent } = context;
    const adminUser = account('root', 'root@example.com');
    const admin = globalRole('admin', 'platform_admin');
    const chatRestore = permission('chat.restore');
    await repositories.userRepository().save(adminUser);
    await repositories.globalRoleRepository().save(admin);
    await repositories.permissionRepository().save(chatRestore);
    await grantGlobalRolePermission.execute(admin.id, chatRestore.id);
    await assignGlobalRole.execute(adminUser.userId, admin.id);

    expect((await restoreChatMessage.execute(sent.id, adminUser.userId)).changed).toBe(true);
  });

  it('refuses a moderator who may only delete', async () => {
    const context = await deletedMessage();
    const moderator = await moderatorWith('chat.delete', context);

    await expect(context.restoreChatMessage.execute(context.sent.id, moderator.userId)).rejects.toEqual(
      expect.objectContaining({ code: 'permission.denied' })
    );
  });

  it('does not let the author undo the decision of a moderator', async () => {
    const { author, messageEvents, messages, restoreChatMessage, sent } = await deletedMessage();

    await expect(restoreChatMessage.execute(sent.id, author.userId)).rejects.toEqual(
      expect.objectContaining({ code: 'permission.denied' })
    );
    expect((await messages.findById(sent.id))?.deletedAt).toBeInstanceOf(Date);
    expect(messageEvents).toHaveLength(1);
  });

  it('leaves a message deleted by its author deleted', async () => {
    const { author, messages, owner, removeChatMessage, restoreChatMessage, sent } = await liveMessage();
    await removeChatMessage.execute(sent.id, author.userId);

    await expect(restoreChatMessage.execute(sent.id, owner.userId)).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.deleted_by_author' })
    );
    expect((await messages.findById(sent.id))?.deletedAt).toBeInstanceOf(Date);
  });

  it('lets the channel owner undo the deletion of an own message', async () => {
    const { owner, removeChatMessage, restoreChatMessage, sendChatMessage, stream } = await liveMessage();
    const own = await sendChatMessage.execute(owner.userId, stream.id, new ChatMessageBody('Moja'));
    await removeChatMessage.execute(own.id, owner.userId);

    expect((await restoreChatMessage.execute(own.id, owner.userId)).changed).toBe(true);
  });

  it('changes and logs nothing when the message is not deleted', async () => {
    const { messageEvents, owner, restoreChatMessage, sent } = await liveMessage();

    expect((await restoreChatMessage.execute(sent.id, owner.userId)).changed).toBe(false);
    expect(messageEvents).toEqual([]);
  });

  it('rejects a message from another stream', async () => {
    const { owner, restoreChatMessage, sent } = await deletedMessage();

    await expect(restoreChatMessage.execute(sent.id, owner.userId, new StreamId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.not_found' })
    );
  });

  it('rejects a missing message', async () => {
    await expect(appTest().restoreChatMessage.execute(new ChatMessageId(), new UserId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.not_found' })
    );
  });
});
