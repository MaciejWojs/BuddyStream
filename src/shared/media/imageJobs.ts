import { z } from 'zod';

import { alertKinds } from '@/modules/alerts/domain/AlertKind';

import { uuidSchema } from '../schemas/base-types';

/** Whose image it is. The worker only sends it back. */
export const imageContextSchema = z.discriminatedUnion('kind', [
  z.object({ alert: z.enum(alertKinds), kind: z.literal('alert'), userId: uuidSchema }),
  z.object({ kind: z.literal('avatar'), userId: uuidSchema }),
  z.object({ kind: z.literal('thumbnail'), streamId: uuidSchema, userId: uuidSchema })
]);

export type ImageContext = z.infer<typeof imageContextSchema>;

/** What the worker is asked for. Its side of these messages is in `media-worker/src/messages.ts`. */
export type ImageJob = {
  context: ImageContext;
  /** A GIF stays animated, in its own size. Otherwise only its first frame is left. */
  keepGif: boolean;
  maxPixels: number;
  source: string;
  /** Beginning of the keys of the results: `<target>-<width>.webp` or `<target>.gif`. */
  target: string;
  widths: readonly number[];
};

export const imageResultSchema = z.compile(
  z.discriminatedUnion('status', [
    z.object({
      context: imageContextSchema,
      format: z.enum(['gif', 'webp']),
      placeholder: z.string(),
      status: z.literal('done'),
      target: z.string()
    }),
    z.object({ context: imageContextSchema, status: z.literal('failed'), target: z.string() })
  ])
);

export type ImageResult = z.infer<typeof imageResultSchema>;

export interface IImageJobs {
  send(job: ImageJob): Promise<void>;
}
