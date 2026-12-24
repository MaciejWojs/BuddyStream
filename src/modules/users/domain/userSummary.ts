import { z } from 'zod';

import { idCodec } from '@/shared/domain/events/codecs';

import { UserId } from './value-objects/UserId';
import { Username } from './value-objects/Username';

const usernameCodec = z.codec(z.string(), z.instanceof(Username), {
  decode: (value) => new Username(value),
  encode: (username) => username.value
});

/** What everybody may see. Domain events carry it in place of the whole user, which has a password hash. */
export const userSummaryCodec = z.object({
  avatarKey: z.string().nullable(),
  avatarPlaceholder: z.string().nullable(),
  id: idCodec(UserId),
  username: usernameCodec
});

export type UserSummary = z.infer<typeof userSummaryCodec>;
