import { z } from '@hono/zod-openapi';

import { uuidSchema } from '@/shared/schemas/base-types';

import { publishingSchema } from './publishing.schema';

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

export const changePublishingBodySchema = z.compile(publishingSchema);

export const replaceStreamKeyParamsSchema = getChannelIngestParamsSchema;
