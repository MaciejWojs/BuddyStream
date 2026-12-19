import { afterEach, describe, expect, it, setSystemTime } from 'bun:test';

import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChatBlockDuration } from '@/modules/chat/domain/value-objects/ChatBlockDuration';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { liveMessage, moderatorWith } from './fixtures';

const minute = new ChatBlockDuration(60);
const body = new ChatMessageBody('Druga');
const error = (code: string) => expect.objectContaining({ code });

afterEach(() => {
  setSystemTime();
});

describe('BlockChatUser', () => {
  it('stops the user from writing and editing until the block expires', async () => {
    const { author, blockChatUser, editChatMessage, getChatAccess, owner, sendChatMessage, sent, stream } =
      await liveMessage();
    setSystemTime(new Date('2026-01-01T12:00:00.000Z'));

    const block = await blockChatUser.execute(stream.channelId, author.userId, minute, owner.userId);

    expect(block.expiresAt).toEqual(new Date('2026-01-01T12:01:00.000Z'));
    expect(await getChatAccess.execute(stream.id, author.userId)).toEqual({
      blockedUntil: block.expiresAt,
      canBlock: false,
      canDelete: false,
      canRestore: false
    });
    await expect(sendChatMessage.execute(author.userId, stream.id, body)).rejects.toEqual(error('chat.user.blocked'));
    await expect(editChatMessage.execute(sent.id, body, author.userId)).rejects.toEqual(error('chat.user.blocked'));

    setSystemTime(new Date('2026-01-01T12:01:00.000Z'));
    expect((await sendChatMessage.execute(author.userId, stream.id, body)).body.value).toBe('Druga');
    expect((await getChatAccess.execute(stream.id, author.userId)).blockedUntil).toBeNull();
  });

  it('replaces the previous block, also with a shorter one', async () => {
    const { author, blockChatUser, owner, repositories, stream } = await liveMessage();
    await blockChatUser.execute(stream.channelId, author.userId, new ChatBlockDuration(3600), owner.userId);
    const shorter = await blockChatUser.execute(stream.channelId, author.userId, minute, owner.userId);

    const blocks = await repositories.chatBlockRepository().findByChannel(stream.channelId);
    expect(blocks.map(({ expiresAt }) => expiresAt)).toEqual([shorter.expiresAt]);
  });

  it('is open to a moderator who holds chat.block, but not against the owner or another moderator', async () => {
    const context = await liveMessage();
    const { author, blockChatUser, owner, stream } = context;
    const moderator = await moderatorWith(['chat.block'], context);

    await expect(
      blockChatUser.execute(stream.channelId, author.userId, minute, moderator.userId)
    ).resolves.toBeDefined();
    for (const userId of [owner.userId, moderator.userId]) {
      await expect(blockChatUser.execute(stream.channelId, userId, minute, moderator.userId)).rejects.toEqual(
        error('chat.block.protected')
      );
    }
    await expect(
      blockChatUser.execute(stream.channelId, moderator.userId, minute, owner.userId)
    ).resolves.toBeDefined();
  });

  it('refuses viewers, moderators without chat.block and an unknown user', async () => {
    const context = await liveMessage();
    const { author, blockChatUser, owner, stream } = context;
    const moderator = await moderatorWith(['chat.delete'], context);

    for (const actorId of [author.userId, moderator.userId]) {
      await expect(blockChatUser.execute(stream.channelId, author.userId, minute, actorId)).rejects.toEqual(
        error('permission.denied')
      );
    }
    await expect(blockChatUser.execute(stream.channelId, new UserId(), minute, owner.userId)).rejects.toEqual(
      error('chat.user.not_found')
    );
  });

  it('accepts only whole seconds between 10 seconds and 14 days', () => {
    for (const seconds of [9, 10.5, 14 * 24 * 3600 + 1, Number.NaN]) {
      expect(() => new ChatBlockDuration(seconds)).toThrow(error('chat.block.duration.invalid'));
    }
    expect(new ChatBlockDuration(10).seconds).toBe(10);
    expect(new ChatBlockDuration(14 * 24 * 3600).seconds).toBe(1_209_600);
  });
});

describe('UnblockChatUser', () => {
  it('lets the user write again and reports whether there was a block', async () => {
    const { author, blockChatUser, owner, sendChatMessage, stream, unblockChatUser } = await liveMessage();
    await blockChatUser.execute(stream.channelId, author.userId, minute, owner.userId);

    await expect(unblockChatUser.execute(stream.channelId, author.userId, author.userId)).rejects.toEqual(
      error('permission.denied')
    );
    expect(await unblockChatUser.execute(stream.channelId, author.userId, owner.userId)).toEqual({ changed: true });
    expect(await unblockChatUser.execute(stream.channelId, author.userId, owner.userId)).toEqual({ changed: false });
    await expect(sendChatMessage.execute(author.userId, stream.id, body)).resolves.toBeDefined();
  });
});

describe('GetChatAccess', () => {
  it('tells each permission apart', async () => {
    const context = await liveMessage();
    const { author, getChatAccess, owner, stream } = context;
    const moderator = await moderatorWith(['chat.delete'], context);

    const access = await Promise.all(
      [owner, moderator, author].map(({ userId }) => getChatAccess.execute(stream.id, userId))
    );
    expect(access).toEqual([
      { blockedUntil: null, canBlock: true, canDelete: true, canRestore: true },
      { blockedUntil: null, canBlock: false, canDelete: true, canRestore: false },
      { blockedUntil: null, canBlock: false, canDelete: false, canRestore: false }
    ]);
  });
});

describe('blocks without a live stream', () => {
  async function quietChannel() {
    const context = appTest();
    const owner = account('ada', 'ada@example.com');
    const viewer = account('bob', 'bob@example.com');
    await context.repositories.userRepository().save(owner);
    await context.repositories.userRepository().save(viewer);
    const channel = await context.createChannel.execute(owner.userId);
    await context.createStream.execute(
      owner.userId,
      channel.id,
      new StreamTitle('Jutro'),
      new StreamDescription('Zapowiedź')
    );
    return { ...context, channelId: channel.id, owner, viewer };
  }

  it('can be placed, listed and lifted while the channel is offline', async () => {
    const { blockChatUser, channelId, listChatBlocks, owner, unblockChatUser, viewer } = await quietChannel();

    await blockChatUser.execute(channelId, viewer.userId, minute, owner.userId);
    expect((await listChatBlocks.execute(channelId, owner.userId)).map((block) => block.userId)).toEqual([
      viewer.userId
    ]);
    expect(await unblockChatUser.execute(channelId, viewer.userId, owner.userId)).toEqual({ changed: true });
    expect(await listChatBlocks.execute(channelId, owner.userId)).toEqual([]);
  });

  it('are listed only to those who may lift them', async () => {
    const { channelId, listChatBlocks, viewer } = await quietChannel();

    await expect(listChatBlocks.execute(channelId, viewer.userId)).rejects.toEqual(error('permission.denied'));
  });

  it('report a channel that does not exist', async () => {
    const { blockChatUser, listChatBlocks, owner, unblockChatUser, viewer } = await quietChannel();
    const missing = new ChannelId();

    await expect(blockChatUser.execute(missing, viewer.userId, minute, owner.userId)).rejects.toEqual(
      error('chat.channel.not_found')
    );
    await expect(unblockChatUser.execute(missing, viewer.userId, owner.userId)).rejects.toEqual(
      error('chat.channel.not_found')
    );
    await expect(listChatBlocks.execute(missing, owner.userId)).rejects.toEqual(error('chat.channel.not_found'));
  });
});
