import { z } from '@hono/zod-openapi';

import { uuidSchema } from '@/shared/scheamas/UUID';

export const getChannelIngestParamsSchema = z.compile(
  z.object({
    channelId: uuidSchema.openapi({
      param: {
        name: 'channelId',
        in: 'path'
      },
      description: 'Identifier of the channel'
    })
  })
);

export const replaceStreamKeyParamsSchema = getChannelIngestParamsSchema;
