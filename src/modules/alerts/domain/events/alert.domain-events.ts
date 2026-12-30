import { z } from 'zod';

import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { idCodec } from '@/shared/domain/events/codecs';

import { queuedAlertSchema } from '../QueuedAlert';

export const alertDomainEvents = {
  'alert.queue.changed': z.compile(
    z.object({
      playing: queuedAlertSchema.nullable(),
      streamerId: idCodec(UserId),
      waiting: queuedAlertSchema.array()
    })
  ),
  // Its turn has come. With all that it shows, so that only one instance has to read it.
  'alert.raised': z.compile(z.object({ alert: queuedAlertSchema, streamerId: idCodec(UserId) })),
  'alert.skipped': z.compile(z.object({ streamerId: idCodec(UserId) }))
} as const satisfies Record<`alert.${string}`, z.ZodType>;
