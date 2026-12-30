import { z } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { textSchema } from '@/shared/schemas/base-types';

const MAX_QUERY_LENGTH = APP_CONFIG.database.limits.streams.max_title_length;

export const channelPageParamsSchema = z.compile(
  z.object({
    username: textSchema.openapi({
      param: {
        name: 'username',
        in: 'path'
      },
      description: 'Name of the channel owner'
    })
  })
);

export const searchQuerySchema = z.compile(
  z.object({
    q: textSchema
      .trim()
      .min(1)
      .max(MAX_QUERY_LENGTH)
      .openapi({
        param: {
          name: 'q',
          in: 'query'
        },
        description: 'Part of a stream title or of a username'
      })
  })
);
