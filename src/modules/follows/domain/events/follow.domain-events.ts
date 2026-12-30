import { z } from 'zod';

import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { idCodec } from '@/shared/domain/events/codecs';

export const followDomainEvents = {
  'follow.created': z.compile(z.object({ followeeId: idCodec(UserId), followerId: idCodec(UserId) }))
} as const satisfies Record<`follow.${string}`, z.ZodType>;
