import { describe, expect, it } from 'bun:test';

import { chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { broadcastChat, type ChatRooms } from '@/modules/chat/api/chatBroadcast';
import { ChatBlockDuration } from '@/modules/chat/domain/value-objects/ChatBlockDuration';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { liveMessage } from '../application/fixtures';

const body = new ChatMessageBody('Druga');
const minute = new ChatBlockDuration(60);

function listen() {
  const { events } = appTest();
  const heard: [room: string, event: string, data: unknown][] = [];
  const rooms: ChatRooms = {
    emitToRoom(room, event, data) {
      expect(chatOutgoingEvents[event].safeParse(data).success).toBe(true);
      heard.push([room, event, data]);
    }
  };
  broadcastChat(events, rooms);
  return heard;
}

describe('broadcastChat', () => {
  it('tells the room about a message that is sent, edited, deleted and restored', async () => {
    const context = await liveMessage();
    const { author, editChatMessage, owner, removeChatMessage, restoreChatMessage, sendChatMessage, stream } = context;
    const heard = listen();
    const room = streamRoom(stream.id.value);

    const { id } = await sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('Pierwsza'));
    await editChatMessage.execute(id, body, author.userId);
    await removeChatMessage.execute(id, owner.userId);
    await restoreChatMessage.execute(id, owner.userId);

    const name = { author: expect.objectContaining({ id: author.userId.value, username: 'bob' }) };
    expect(heard).toEqual([
      [room, 'chat.message.sent', expect.objectContaining({ ...name, body: 'Pierwsza', id: id.value })],
      [room, 'chat.message.edited', expect.objectContaining({ body: 'Druga', id: id.value })],
      [room, 'chat.message.deleted', expect.objectContaining({ id: id.value })],
      [
        room,
        'chat.message.restored',
        expect.objectContaining({ ...name, authorId: author.userId.value, body: 'Druga', id: id.value })
      ]
    ]);
  });

  it('tells the room of the live stream about a block and its end', async () => {
    const { author, blockChatUser, owner, stream, unblockChatUser } = await liveMessage();
    const heard = listen();
    const room = streamRoom(stream.id.value);
    const target = { streamId: stream.id.value, userId: author.userId.value };

    const block = await blockChatUser.execute(stream.channelId, author.userId, minute, owner.userId);
    await unblockChatUser.execute(stream.channelId, author.userId, owner.userId);

    expect(heard).toEqual([
      [room, 'chat.block.placed', { ...target, expiresAt: block.expiresAt.toISOString() }],
      [room, 'chat.block.lifted', target]
    ]);
  });

  it('tells the room the new counts, but not who has reacted', async () => {
    const { author, reactToStream, stream } = await liveMessage();
    const heard = listen();

    await reactToStream.execute(author.userId, stream.id, 'like');

    expect(heard).toEqual([
      [streamRoom(stream.id.value), 'chat.reactions.changed', { dislikes: 0, likes: 1, streamId: stream.id.value }]
    ]);
  });

  it('says nothing when nothing has changed', async () => {
    const { author, owner, removeChatMessage, restoreChatMessage, sent, stream, unblockChatUser } = await liveMessage();
    await removeChatMessage.execute(sent.id, owner.userId);
    const heard = listen();

    await removeChatMessage.execute(sent.id, owner.userId);
    await unblockChatUser.execute(stream.channelId, author.userId, owner.userId);
    await expect(restoreChatMessage.execute(sent.id, author.userId)).rejects.toBeDefined();
    expect(heard).toEqual([]);

    await restoreChatMessage.execute(sent.id, owner.userId);
    await restoreChatMessage.execute(sent.id, owner.userId);
    expect(heard).toHaveLength(1);
  });

  it('says nothing about a block on a channel that is not live', async () => {
    const { blockChatUser, createChannel, createStream, unblockChatUser, users } = appTest();
    const owner = account('ada', 'ada@example.com');
    const viewer = account('bob', 'bob@example.com');
    await users.save(owner);
    await users.save(viewer);
    const { id } = await createChannel.execute(owner.userId);
    await createStream.execute(owner.userId, id, new StreamTitle('Jutro'), new StreamDescription('Zapowiedź'));
    const heard = listen();

    await blockChatUser.execute(id, viewer.userId, minute, owner.userId);
    await unblockChatUser.execute(id, viewer.userId, owner.userId);

    expect(heard).toEqual([]);
  });
});
