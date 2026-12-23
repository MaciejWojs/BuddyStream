import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';

import { type ENV } from '@/shared/types/HonoENV';

/** The session of the caller. Answers 401 when there is none. */
export function requireSession(c: Context<ENV>) {
  const session = c.get('jwt-payload');
  if (!session) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }
  return session;
}
