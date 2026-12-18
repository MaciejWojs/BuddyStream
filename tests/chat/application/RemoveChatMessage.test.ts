import { describe, expect, it } from 'bun:test';

import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole, permission, streamerRole } from '../../authorization/application/fixtures';

async function liveMessage() {
  const context = appTest();
  const owner = account('ada', 'ada@example.com');
  const author = account('bob', 'bob@example.com');
  await context.repositories.userRepository().save(owner);
  await context.repositories.userRepository().save(author);
  const channel = await context.createChannel.execute(owner.userId);
  const created = await context.createStream.execute(
    owner.userId,
    channel.id,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa')
  );
  const stream = await context.markStreamLive.execute(
    created.id,
    new Date('2026-01-01T00:00:00.000Z'),
    new IvsStreamId('st-1a2b3c')
  );
  const sent = await context.sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('Pierwsza'));
  return { ...context, author, owner, sent, stream };
}

describe('RemoveChatMessage', () => {
  it('deletes a live message for its author', async () => {
    const { messages, removeChatMessage, author, sent } = await liveMessage();

    const removed = await removeChatMessage.execute(sent.id, author.userId);

    expect(removed.changed).toBe(true);
    expect(removed.message.deletedAt).toBeInstanceOf(Date);
    expect((await messages.findById(sent.id))?.deletedAt?.toISOString()).toBe(removed.message.deletedAt?.toISOString());
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('deletes a live message for the channel owner', async () => {
    const { messageEvents, messages, removeChatMessage, owner, sent } = await liveMessage();

    const removed = await removeChatMessage.execute(sent.id, owner.userId);

    expect(removed.changed).toBe(true);
    expect((await messages.findById(sent.id))?.deletedAt).toBeInstanceOf(Date);
    expect(messageEvents).toEqual([
      expect.objectContaining({
        actor_id: owner.userId.value,
        message_id: sent.id.value,
        payload: { type: 'deleted' }
      })
    ]);
  });

  it('deletes a live message for a moderator of that streamer', async () => {
    const { repositories, assignStreamerRole, grantStreamerRolePermission, removeChatMessage, owner, sent } =
      await liveMessage();
    const moderatorUser = account('mod', 'mod@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(moderatorUser);
    await repositories.streamerRoleRepository().save(moderator);
    await repositories.permissionRepository().save(chatDelete);
    await grantStreamerRolePermission.execute(moderator.id, chatDelete.id);
    await assignStreamerRole.execute(owner.userId, moderatorUser.userId, moderator.id);

    const removed = await removeChatMessage.execute(sent.id, moderatorUser.userId);

    expect(removed.changed).toBe(true);
    expect(removed.message.deletedAt).toBeInstanceOf(Date);
  });

  it('deletes a live message for an admin who holds chat.delete', async () => {
    const { repositories, assignGlobalRole, grantGlobalRolePermission, removeChatMessage, sent } = await liveMessage();
    const adminUser = account('root', 'root@example.com');
    const admin = globalRole('admin', 'platform_admin');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(adminUser);
    await repositories.globalRoleRepository().save(admin);
    await repositories.permissionRepository().save(chatDelete);
    await grantGlobalRolePermission.execute(admin.id, chatDelete.id);
    await assignGlobalRole.execute(adminUser.userId, admin.id);

    const removed = await removeChatMessage.execute(sent.id, adminUser.userId);

    expect(removed.changed).toBe(true);
    expect(removed.message.deletedAt).toBeInstanceOf(Date);
  });

  it('rejects someone who is not the author, the owner, or a holder of chat.delete', async () => {
    const { messageEvents, messages, removeChatMessage, sent } = await liveMessage();

    await expect(removeChatMessage.execute(sent.id, new UserId())).rejects.toEqual(
      expect.objectContaining({ code: 'permission.denied', message: 'Permission denied' })
    );
    expect(messageEvents).toEqual([]);
    expect((await messages.findById(sent.id))?.deletedAt).toBeNull();
  });

  it('keeps the original deletedAt when the message is removed again', async () => {
    const { messageEvents, messages, removeChatMessage, author, sent } = await liveMessage();

    const first = await removeChatMessage.execute(sent.id, author.userId);
    const second = await removeChatMessage.execute(sent.id, author.userId);

    expect(second.changed).toBe(false);
    expect(messageEvents).toHaveLength(1);
    expect(second.message.deletedAt?.toISOString()).toBe(first.message.deletedAt?.toISOString());
    expect((await messages.findById(sent.id))?.deletedAt?.toISOString()).toBe(first.message.deletedAt?.toISOString());
  });

  it('rejects a message from another stream before saving', async () => {
    const { messages, removeChatMessage, author, sent } = await liveMessage();

    await expect(removeChatMessage.execute(sent.id, author.userId, new StreamId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.not_found', message: 'Chat message not found' })
    );
    expect((await messages.findById(sent.id))?.deletedAt).toBeNull();
  });

  it('rejects a missing message', async () => {
    const { removeChatMessage } = appTest();

    await expect(removeChatMessage.execute(new ChatMessageId(), new UserId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.not_found', message: 'Chat message not found' })
    );
  });

  it('rejects a stream that is not live', async () => {
    const { createChannel, createStream, messages, removeChatMessage } = appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const stream = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );
    const authorId = new UserId();
    const sent = new ChatMessage(
      new ChatMessageId(),
      stream.id,
      authorId,
      new ChatMessageBody('Pierwsza'),
      null,
      new Date(),
      null
    );
    await messages.save(sent);

    await expect(removeChatMessage.execute(sent.id, authorId)).rejects.toEqual(
      expect.objectContaining({
        code: 'chat.stream.not_live',
        message: 'Chat is only available while the stream is live'
      })
    );
    expect((await messages.findById(sent.id))?.deletedAt).toBeNull();
  });

  it('rejects a message whose stream does not exist', async () => {
    const { messages, removeChatMessage } = appTest();
    const authorId = new UserId();
    const sent = new ChatMessage(
      new ChatMessageId(),
      new StreamId(),
      authorId,
      new ChatMessageBody('Pierwsza'),
      null,
      new Date(),
      null
    );
    await messages.save(sent);

    await expect(removeChatMessage.execute(sent.id, authorId)).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found', message: 'Stream not found' })
    );
  });
});
