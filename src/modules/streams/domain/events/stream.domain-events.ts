import { z } from 'zod';

import { userSummaryCodec } from '@/modules/users/domain/userSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { dateCodec, idCodec } from '@/shared/domain/events/codecs';

import { StreamDescription } from '../value-objects/StreamDescription';
import { StreamId } from '../value-objects/StreamId';
import { StreamTitle } from '../value-objects/StreamTitle';
import { ThumbnailKey } from '../value-objects/ThumbnailKey';

const titleCodec = z.codec(z.string(), z.instanceof(StreamTitle), {
  decode: (value) => new StreamTitle(value),
  encode: (title) => title.value
});

const descriptionCodec = z.codec(z.string(), z.instanceof(StreamDescription), {
  decode: (value) => new StreamDescription(value),
  encode: (description) => description.value
});

const thumbnailKeyCodec = z.codec(z.string(), z.instanceof(ThumbnailKey), {
  decode: (value) => new ThumbnailKey(value),
  encode: (key) => key.value
});

export const streamDomainEvents = {
  // All of it, not only what has changed, so that a missed event is made up for by the next one.
  'stream.changed': z.compile(
    z.object({
      appearance: z.object({
        description: descriptionCodec,
        thumbnailKey: thumbnailKeyCodec.nullable(),
        thumbnailPlaceholder: z.string().nullable(),
        title: titleCodec
      }),
      streamId: idCodec(StreamId)
    })
  ),
  'stream.ended': z.compile(
    z.object({
      endedAt: dateCodec,
      streamId: idCodec(StreamId)
    })
  ),
  // The followers travel with the event, so that only one instance has to read them.
  'stream.started': z.compile(
    z.object({
      followerIds: z.array(idCodec(UserId)),
      owner: userSummaryCodec,
      startedAt: dateCodec,
      streamId: idCodec(StreamId),
      title: titleCodec
    })
  )
} as const satisfies Record<`stream.${string}`, z.ZodType>;
