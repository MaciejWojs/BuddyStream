import { describe, expect, it } from 'bun:test';

import { CreateChannel } from '@/modules/channels/application/usecases/CreateChannel';
import { ChannelDaoTest } from '@/modules/channels/infrastructure/dao/Channel.dao.test';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { SendChatMessage } from '@/modules/chat/application/usecases/SendChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageDaoTest } from '@/modules/chat/infrastructure/dao/ChatMessage.dao.test';
import { ChatMessageRepository } from '@/modules/chat/infrastructure/repository/ChatMessage.repository';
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
  const messages = new ChatMessageRepository(new ChatMessageDaoTest());
  return {
    messages,
    streams,
    createChannel: new CreateChannel(channels),
    createStream: new CreateStream(streams, channels),
    markStreamLive: new MarkStreamLive(streams),
    sendChatMessage: new SendChatMessage(messages, streams)
  };
}

async function liveStream() {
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
  return { ...context, stream };
}

describe('SendChatMessage', () => {
  it('saves a message while the stream is live', async () => {
    const { messages, sendChatMessage, stream } = await liveStream();
    const authorId = new UserId();

    const sent = await sendChatMessage.execute(authorId, stream.id, new ChatMessageBody('  Cześć  '));

    expect(sent.body.value).toBe('Cześć');
    expect(sent.deletedAt).toBeNull();
    expect(sent.authorId.value).toBe(authorId.value);
    expect(sent.streamId.value).toBe(stream.id.value);
    const stored = await messages.findById(sent.id);
    expect(stored?.body.value).toBe('Cześć');
    expect(stored?.updatedAt).toBeNull();
  });

  it('rejects a missing stream', async () => {
    const { sendChatMessage } = setup();

    await expect(sendChatMessage.execute(new UserId(), new StreamId(), new ChatMessageBody('Cześć'))).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found', message: 'Stream not found' })
    );
  });

  it('rejects a stream that is not live', async () => {
    const { createChannel, createStream, sendChatMessage } = setup();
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
