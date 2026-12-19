import { z } from 'zod';

import { idCodec } from '@/shared/domain/events/codecs';

import { RefreshTokenId } from '../value-objects/RefreshTokenId';

export const authDomainEvents = {
  'auth.session.ended': z.compile(z.object({ sessionId: idCodec(RefreshTokenId) }))
} as const satisfies Record<`auth.${string}`, z.ZodType>;
