import { z } from 'zod';

import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { idCodec } from '@/shared/domain/events/codecs';

export const authorizationDomainEvents = {
  'authorization.moderator.added': z.compile(z.object({ streamerId: idCodec(UserId), userId: idCodec(UserId) })),
  // Says only whose roles have changed. What they allow now has to be read again, so an old event cannot grant anything.
  'authorization.roles.changed': z.compile(z.object({ userId: idCodec(UserId) }))
} as const satisfies Record<`authorization.${string}`, z.ZodType>;
