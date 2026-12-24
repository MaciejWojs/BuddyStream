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
import { account } from '../../authorization/application/fixtures';

async function liveMessage() {
  const context = appTest();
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
  const author = account('bob', 'bob@example.com');
  await context.users.save(author);
  const authorId = author.userId;
  const sent = await context.sendChatMessage.execute(authorId, stream.id, new ChatMessageBody('Pierwsza'));
  return { ...context, authorId, sent, stream };
}

describe('EditChatMessage', () => {
  it('replaces the body and stores the previous one while the stream is live', async () => {
    const { authorId, messageEdits, messages, editChatMessage, sent } = await liveMessage();

    const edited = await editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), authorId);

    expect(edited.message.body.value).toBe('Druga');
    expect(edited.message.authorId.value).toBe(sent.authorId.value);
    expect(edited.edit.previousBody.value).toBe('Pierwsza');
    expect(edited.edit.editedBy.value).toBe(authorId.value);
    expect((await messages.findById(sent.id))?.body.value).toBe('Druga');
    expect(messageEdits).toEqual([
      expect.objectContaining({ edited_by: authorId.value, message_id: sent.id.value, previous_body: 'Pierwsza' })
    ]);
  });

  it('rejects a message from another stream before saving', async () => {
    const { messages, editChatMessage, sent } = await liveMessage();

    await expect(
      editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId(), new StreamId())
    ).rejects.toEqual(expect.objectContaining({ code: 'chat.message.not_found', message: 'Chat message not found' }));
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('rejects a missing message', async () => {
    const { editChatMessage } = appTest();

    await expect(
      editChatMessage.execute(new ChatMessageId(), new ChatMessageBody('Druga'), new UserId())
    ).rejects.toEqual(expect.objectContaining({ code: 'chat.message.not_found', message: 'Chat message not found' }));
  });

  it('rejects an editor who is not the author', async () => {
    const { messages, editChatMessage, sent } = await liveMessage();

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId())).rejects.toEqual(
      expect.objectContaining({
        code: 'chat.message.not_author',
        message: 'Only the author can edit a chat message'
      })
    );
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('rejects a deleted message', async () => {
    const { messages, editChatMessage, removeChatMessage, sent } = await liveMessage();
    await removeChatMessage.execute(sent.id, sent.authorId);

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), sent.authorId)).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.deleted', message: 'Deleted chat message cannot be edited' })
    );
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('rejects a stream that is not live', async () => {
    const { createChannel, createStream, messages, editChatMessage } = appTest();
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
    await messages.add(sent);

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId())).rejects.toEqual(
      expect.objectContaining({
        code: 'chat.stream.not_live',
        message: 'Chat is only available while the stream is live'
      })
    );
    expect((await messages.findById(sent.id))?.body.value).toBe('Pierwsza');
  });

  it('rejects a message whose stream does not exist', async () => {
    const { messages, editChatMessage } = appTest();
    const sent = new ChatMessage(
      new ChatMessageId(),
      new StreamId(),
      new UserId(),
      new ChatMessageBody('Pierwsza'),
      null,
      new Date(),
      null
    );
    await messages.add(sent);

    await expect(editChatMessage.execute(sent.id, new ChatMessageBody('Druga'), new UserId())).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found', message: 'Stream not found' })
    );
  });
});
