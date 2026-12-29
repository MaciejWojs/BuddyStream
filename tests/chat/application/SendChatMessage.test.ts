import { describe, expect, it } from 'bun:test';

import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

async function liveStream() {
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
  return { ...context, stream };
}

describe('SendChatMessage', () => {
  it('saves a message while the stream is live', async () => {
    const { messages, sendChatMessage, stream, users } = await liveStream();
    const author = account('bob', 'bob@example.com');
    await users.save(author);
    const authorId = author.userId;

    const sent = await sendChatMessage.execute(authorId, stream.id, new ChatMessageBody('  Cześć  '));

    expect(sent.body.value).toBe('Cześć');
    expect(sent.deletedAt).toBeNull();
    expect(sent.authorId.value).toBe(authorId.value);
    expect(sent.streamId.value).toBe(stream.id.value);
    const stored = await messages.findById(sent.id);
    expect(stored?.body.value).toBe('Cześć');
    expect(stored?.updatedAt).toBeNull();
  });

  it('saves and announces a message sent twice with the same id only once', async () => {
    const { events, messages, sendChatMessage, stream, users } = await liveStream();
    const author = account('bob', 'bob@example.com');
    await users.save(author);
    const announced: string[] = [];
    events.on('chat.message.sent', ({ message }) => {
      announced.push(message.id.value);
    });
    const id = new ChatMessageId();
    const send = async (body = 'Cześć') =>
      sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody(body), id);

    const [first, second] = await Promise.all([send(), send()]);

    expect(second.id.value).toBe(first.id.value);
    expect(await messages.findRecentByStream(stream.id, 10)).toHaveLength(1);
    expect(announced).toEqual([id.value]);
    await expect(send('Hej')).rejects.toEqual(expect.objectContaining({ code: 'chat.message.id_taken' }));
  });

  it('does not show the message of somebody else for its id', async () => {
    const { sendChatMessage, stream, users } = await liveStream();
    const [author, other] = [account('bob', 'bob@example.com'), account('eve', 'eve@example.com')];
    await Promise.all([users.save(author), users.save(other)]);
    const body = new ChatMessageBody('Cześć');
    const { id } = await sendChatMessage.execute(author.userId, stream.id, body);

    await expect(sendChatMessage.execute(other.userId, stream.id, body, id)).rejects.toEqual(
      expect.objectContaining({ code: 'chat.message.id_taken' })
    );
  });

  it('rejects an author who no longer exists', async () => {
    const { sendChatMessage, stream } = await liveStream();

    await expect(sendChatMessage.execute(new UserId(), stream.id, new ChatMessageBody('Cześć'))).rejects.toEqual(
      expect.objectContaining({ code: 'chat.user.not_found' })
    );
  });

  it('rejects a missing stream', async () => {
    const { sendChatMessage } = appTest();

    await expect(sendChatMessage.execute(new UserId(), new StreamId(), new ChatMessageBody('Cześć'))).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found', message: 'Stream not found' })
    );
  });

  it('rejects a stream that is not live', async () => {
    const { createChannel, createStream, sendChatMessage } = appTest();
    const ownerId = new UserId();
    const channel = await createChannel.execute(ownerId);
    const stream = await createStream.execute(
      ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    await expect(sendChatMessage.execute(new UserId(), stream.id, new ChatMessageBody('Cześć'))).rejects.toEqual(
      expect.objectContaining({
        code: 'chat.stream.not_live',
        message: 'Chat is only available while the stream is live'
      })
    );
  });
});
