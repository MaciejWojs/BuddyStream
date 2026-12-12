import { type Hook } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';

import { type ENV } from '@/shared/types/HonoENV';

export const defaultHook: Hook<unknown, ENV, string, unknown> = (result) => {
  if (!result.success) {
    throw new HTTPException(422, {
      message: 'ValidationError',
      cause: result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        error: issue.message
      }))
    });
  }
};
