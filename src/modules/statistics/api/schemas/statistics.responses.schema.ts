import { z } from '@hono/zod-openapi';

export const monthlyStatisticsPayloadSchema = z.compile(
  z.array(
    z
      .object({
        averageMs: z.number().openapi({
          description: 'Average length of a stream, in milliseconds'
        }),
        month: z.string().openapi({
          description: 'Month in which the streams started, in Polish time',
          example: '2026-12'
        }),
        streams: z.int().openapi({
          description: 'Number of streams that have ended'
        })
      })
      .openapi('StreamMonth')
  )
);
