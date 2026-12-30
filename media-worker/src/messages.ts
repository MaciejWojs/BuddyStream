import { z } from 'zod';

/** What the backend asks for. Its side of these messages is in `src/shared/media/imageJobs.ts`. */
export const jobSchema = z.compile(
  z.object({
    /** Comes back in the result. It says what the backend wants to do next. */
    context: z.unknown(),
    /** A GIF stays animated, in its own size. Otherwise only its first frame is left. */
    keepGif: z.boolean(),
    maxPixels: z.int().positive(),
    /** Key of the uploaded file. */
    source: z.string().min(1),
    /** Beginning of the keys of the results: `<target>-<width>.webp` or `<target>.gif`. */
    target: z.string().min(1),
    widths: z.array(z.int().positive()).min(1)
  })
);

export type Job = z.infer<typeof jobSchema>;

export type Result = { context: unknown; target: string } & (
  { format: 'gif' | 'webp'; placeholder: string; status: 'done' } | { status: 'failed' }
);
