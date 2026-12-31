import { z } from '@hono/zod-openapi';

import { uuidSchema } from '@/shared/schemas/base-types';

export const createStreamParamsSchema = z.compile(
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

export const createStreamBodySchema = z.compile(
  z.object({
    title: z.string().openapi({
      description: 'Title of the stream'
    }),
    description: z.string().openapi({
      description: 'Description of the stream'
    })
  })
);

export const getStreamParamsSchema = z.compile(
  z.object({
    streamId: uuidSchema.openapi({
      param: {
        name: 'streamId',
        in: 'path'
      },
      description: 'Identifier of the stream'
    })
  })
);

export const cancelStreamParamsSchema = getStreamParamsSchema;

export const recordingParamsSchema = getStreamParamsSchema;

export const changeRecordingBodySchema = z.compile(
  z.object({
    public: z.boolean().openapi({
      description: 'Whether everybody can watch it, or only the owner'
    })
  })
);

export const publishStreamParamsSchema = getStreamParamsSchema;

export const endStreamParamsSchema = getStreamParamsSchema;

export const changeStreamDetailsParamsSchema = getStreamParamsSchema;

export const changeStreamDetailsBodySchema = createStreamBodySchema;

export const changeStreamThumbnailParamsSchema = getStreamParamsSchema;

export const changeStreamThumbnailBodySchema = z.compile(
  z.object({
    image: z.file().openapi({
      type: 'string',
      format: 'binary',
      description: 'Thumbnail image'
    })
  })
);
