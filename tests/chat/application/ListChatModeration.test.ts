import { describe, expect, it } from 'bun:test';

import { ChatBlockDuration } from '@/modules/chat/domain/value-objects/ChatBlockDuration';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';

import { liveMessage } from './fixtures';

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

    expect(removed.map(({ deletedBy, message }) => [message.id.value, deletedBy.value])).toEqual([
      [sent.id.value, owner.userId.value]
    ]);
    expect(blocks.map(({ userId }) => userId.value)).toEqual([author.userId.value]);
  });

  it('no longer lists a restored message', async () => {
    const { listChatModeration, owner, removeChatMessage, restoreChatMessage, sent, stream } = await liveMessage();
    await removeChatMessage.execute(sent.id, owner.userId);
    await restoreChatMessage.execute(sent.id, owner.userId);

    expect((await listChatModeration.execute(stream.id, owner.userId)).removed).toEqual([]);
  });

  it('is closed to viewers', async () => {
    const { author, listChatModeration, stream } = await liveMessage();

    await expect(listChatModeration.execute(stream.id, author.userId)).rejects.toEqual(
      expect.objectContaining({ code: 'permission.denied' })
    );
  });
});
