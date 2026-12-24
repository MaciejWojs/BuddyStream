import { describe, expect, it } from 'bun:test';

import { ChatBlockDuration } from '@/modules/chat/domain/value-objects/ChatBlockDuration';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';

import { liveMessage, moderatorWith } from './fixtures';

describe('ListChatModeration', () => {
  it('lists what moderation did and leaves out what authors deleted themselves', async () => {
    const context = await liveMessage();
    const { author, blockChatUser, listChatModeration, owner, removeChatMessage, sendChatMessage, sent, stream } =
      context;
    const regretted = await sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('Ups'));
    await removeChatMessage.execute(regretted.id, author.userId);
    await removeChatMessage.execute(sent.id, owner.userId);
    await blockChatUser.execute(stream.channelId, author.userId, new ChatBlockDuration(60), owner.userId);

    const { blocks, removed } = await listChatModeration.execute(stream.id, owner.userId);

    expect(
      removed.map(({ author, deletedBy, message }) => [message.id.value, author.username.value, deletedBy.value])
    ).toEqual([[sent.id.value, 'bob', owner.userId.value]]);
    expect(blocks.map(({ block, user }) => [block.userId.value, user.username.value])).toEqual([
      [author.userId.value, 'bob']
    ]);
  });

  it('no longer lists a restored message', async () => {
    const { listChatModeration, owner, removeChatMessage, restoreChatMessage, sent, stream } = await liveMessage();
    await removeChatMessage.execute(sent.id, owner.userId);
    await restoreChatMessage.execute(sent.id, owner.userId);

    expect((await listChatModeration.execute(stream.id, owner.userId)).removed).toEqual([]);
  });

  it.each([
    ['chat.block', 1, 0],
    ['chat.restore', 0, 1]
  ])('shows somebody with only %s no more than they may undo', async (code, blockCount, removedCount) => {
    const context = await liveMessage();
    const { author, blockChatUser, listChatModeration, owner, removeChatMessage, sent, stream } = context;
    await removeChatMessage.execute(sent.id, owner.userId);
    await blockChatUser.execute(stream.channelId, author.userId, new ChatBlockDuration(60), owner.userId);
    const moderator = await moderatorWith([code], context);

    const { blocks, removed } = await listChatModeration.execute(stream.id, moderator.userId);

    expect([blocks.length, removed.length]).toEqual([blockCount, removedCount]);
  });

  it('is closed to somebody who may only delete', async () => {
    const context = await liveMessage();
    const moderator = await moderatorWith(['chat.delete'], context);

    await expect(context.listChatModeration.execute(context.stream.id, moderator.userId)).rejects.toEqual(
      expect.objectContaining({ code: 'permission.denied' })
    );
  });

  it('is closed to viewers', async () => {
    const { author, listChatModeration, stream } = await liveMessage();

    await expect(listChatModeration.execute(stream.id, author.userId)).rejects.toEqual(
      expect.objectContaining({ code: 'permission.denied' })
    );
  });
});
