import { z } from 'zod';

import { userSummaryCodec } from '@/modules/users/domain/userSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { dateCodec, idCodec } from '@/shared/domain/events/codecs';

import { StreamId } from '../value-objects/StreamId';
import { StreamTitle } from '../value-objects/StreamTitle';

const titleCodec = z.codec(z.string(), z.instanceof(StreamTitle), {
  decode: (value) => new StreamTitle(value),
  encode: (title) => title.value
});

export const streamDomainEvents = {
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
