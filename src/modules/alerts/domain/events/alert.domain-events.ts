import { z } from 'zod';

import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { idCodec } from '@/shared/domain/events/codecs';

export const alertDomainEvents = {
  // All that an alert shows, so that only one instance has to read it.
  'alert.raised': z.compile(
    z.object({
      imageKey: z.string().nullable(),
      message: z.string(),
      nick: z.string(),
      soundKey: z.string().nullable(),
      streamerId: idCodec(UserId),
      volume: z.number()
    })
  )
} as const satisfies Record<`alert.${string}`, z.ZodType>;
