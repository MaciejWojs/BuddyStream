import { describe, expect, it } from 'bun:test';

import { CreateChannel } from '@/modules/channels/application/usecases/CreateChannel';
import { ChannelDaoTest } from '@/modules/channels/infrastructure/dao/Channel.dao.test';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { EditChatMessage } from '@/modules/chat/application/usecases/EditChatMessage';
import { SendChatMessage } from '@/modules/chat/application/usecases/SendChatMessage';
import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { ChatMessageDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessage.dao.test';
import { ChatMessageEditDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessageEdit.dao.test';
import { ChatMessageRepository } from '@/modules/chat/infrastructure/repository/ChatMessage.repository';
import { ChatMessageEditRepository } from '@/modules/chat/infrastructure/repository/ChatMessageEdit.repository';
import { CreateStream } from '@/modules/streams/application/usecases/CreateStream';
import { MarkStreamLive } from '@/modules/streams/application/usecases/MarkStreamLive';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { StreamDaoTest } from '@/modules/streams/infrastructure/dao/Stream.dao.test';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

function setup() {
  const channels = new ChannelRepository(new ChannelDaoTest());
  const streams = new StreamRepository(new StreamDaoTest());
  const messageDao = new ChatMessageDaoTest();
  const messages = new ChatMessageRepository(messageDao);
  const edits = new ChatMessageEditRepository(new ChatMessageEditDaoTest(messageDao));
  return {
    edits,
    messages,
    streams,
    createChannel: new CreateChannel(channels),
    createStream: new CreateStream(streams, channels),
    markStreamLive: new MarkStreamLive(streams),
    sendChatMessage: new SendChatMessage(messages, streams),
    editChatMessage: new EditChatMessage(messages, edits, streams)
  };
}

async function liveMessage() {
  const context = setup();
  const ownerId = new UserId();
  const channel = await context.createChannel.execute(ownerId);
  const created = await context.createStream.execute(
    ownerId,
    channel.id,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa')
  );
  const stream = await context.markStreamLive.execute(
    created.id,
    new Date('2026-01-01T00:00:00.000Z'),
    new IvsStreamId('st-1a2b3c')
  );
  const authorId = new UserId();
  const sent = await context.sendChatMessage.execute(authorId, stream.id, new ChatMessageBody('Pierwsza'));
  return { ...context, authorId, sent, stream };
}

describe('EditChatMessage', () => {
  it('replaces the body and stores the previous one while the stream is live', async () => {
    const { edits, messages, editChatMessage, sent } = await liveMessage();
    const editorId = new UserId();

    const edited = await editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), editorId);

    expect(edited.message.body.value).toBe('Druga');
    expect(edited.message.authorId.value).toBe(sent.authorId.value);
    expect(edited.edit.previousBody.value).toBe('Pierwsza');
    expect(edited.edit.editedBy.value).toBe(editorId.value);
    expect((await messages.findById(sent.id))?.body.value).toBe('Druga');
    expect((await edits.findById(edited.edit.id))?.previousBody.value).toBe('Pierwsza');
  });

  it('rejects a missing message', async () => {
    const { editChatMessage } = setup();

    await expect(
      editChatMessage.execute(new ChatMessageId(), new ChatMessageBody('Druga'), new UserId())
    ).rejects.toEqual(expect.objectContaining({ code: 'chat.message.not_found', message: 'Chat message not found' }));
  });

  it('rejects a deleted message', async () => {
    const { messages, editChatMessage, sent } = await liveMessage();
    const stored = await messages.findById(sent.id);
    await messages.save(stored!.remove());

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.deleted', message: 'Deleted chat message cannot be edited' })
    );
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('rejects a stream that is not live', async () => {
    const { createChannel, createStream, messages, editChatMessage } = setup();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const stream = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );
    const sent = new ChatMessage(
      new ChatMessageId(),
      stream.id,
      new UserId(),
      new ChatMessageBody('Pierwsza'),
      null,
      new Date(),
      null
    );
    await messages.save(sent);

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId())).rejects.toEqual(
      expect.objectContaining({
        code: 'chat.stream.not_live',
        message: 'Chat is only available while the stream is live'
      })
    );
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('rejects a message whose stream does not exist', async () => {
    const { messages, editChatMessage } = setup();
    const sent = new ChatMessage(
      new ChatMessageId(),
      new StreamId(),
      new UserId(),
      new ChatMessageBody('Pierwsza'),
      null,
      new Date(),
      null
    );
    await messages.save(sent);

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found', message: 'Stream not found' })
    );
  });
});
