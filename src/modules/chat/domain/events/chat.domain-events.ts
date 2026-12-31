import { z } from 'zod';

import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { userSummaryCodec } from '@/modules/users/domain/userSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { dateCodec, idCodec } from '@/shared/domain/events/codecs';

import { ChatBlock } from '../entities/ChatBlock';
import { ChatMessage } from '../entities/ChatMessage';
import { ChatMessageBody } from '../value-objects/ChatMessageBody';
import { ChatMessageId } from '../value-objects/ChatMessageId';

const bodyCodec = z.codec(z.string(), z.instanceof(ChatMessageBody), {
  decode: (value) => new ChatMessageBody(value),
  encode: (body) => body.value
});

const messageCodec = z.codec(
  z.object({
    authorId: idCodec(UserId),
    body: bodyCodec,
    createdAt: dateCodec,
    deletedAt: dateCodec.nullable(),
    id: idCodec(ChatMessageId),
    streamId: idCodec(StreamId),
    updatedAt: dateCodec.nullable()
  }),
  z.instanceof(ChatMessage),
  {
    decode: (row) =>
      new ChatMessage(row.id, row.streamId, row.authorId, row.body, row.deletedAt, row.createdAt, row.updatedAt),
    encode: (message) => message
  }
);

const blockCodec = z.codec(
  z.object({
    blockedBy: idCodec(UserId),
    channelId: idCodec(ChannelId),
    createdAt: dateCodec,
    expiresAt: dateCodec,
    userId: idCodec(UserId)
  }),
  z.instanceof(ChatBlock),
  {
    decode: (row) => new ChatBlock(row.channelId, row.userId, row.blockedBy, row.expiresAt, row.createdAt),
    encode: (block) => block
  }
);

const messageEvent = z.compile(z.object({ message: messageCodec }));

// The author travels with the event, so that only one instance has to read it.
const authoredMessageEvent = z.compile(z.object({ author: userSummaryCodec, message: messageCodec }));

export const chatDomainEvents = {
  // Blocks change also when the channel is not live, but then there is no chat to tell and nothing is published.
  'chat.block.lifted': z.compile(
    z.object({ channelId: idCodec(ChannelId), streamId: idCodec(StreamId), userId: idCodec(UserId) })
  ),
  'chat.block.placed': z.compile(z.object({ block: blockCodec, streamId: idCodec(StreamId), user: userSummaryCodec })),
  'chat.message.deleted': messageEvent,
  'chat.message.edited': messageEvent,
  'chat.message.restored': authoredMessageEvent,
  'chat.message.sent': authoredMessageEvent,
  'chat.overlay.tested': z.compile(z.object({ body: bodyCodec, streamer: userSummaryCodec })),
  'chat.reactions.changed': z.compile(
    z.object({ dislikes: z.int().nonnegative(), likes: z.int().nonnegative(), streamId: idCodec(StreamId) })
  )
} as const satisfies Record<`chat.${string}`, z.ZodType>;
