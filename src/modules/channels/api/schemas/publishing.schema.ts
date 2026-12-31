import { z } from '@hono/zod-openapi';

export const publishingSchema = z
  .object({
    recordings: z.boolean().openapi({
      description: 'Whether everybody can watch the recording of a public stream as soon as it is ready'
    }),
    streams: z.boolean().openapi({
      description: 'Whether everybody can watch a stream from its start'
    })
  })
  .openapi('Publishing');
