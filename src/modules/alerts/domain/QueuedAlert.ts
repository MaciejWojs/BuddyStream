import { z } from 'zod';

import { alertKinds } from './AlertKind';

/** All that an alert shows, as it was when it was raised. */
export const queuedAlertSchema = z.compile(
  z.object({
    /** UUIDv7, so the ids say also which one is first. */
    id: z.string(),
    imageKey: z.string().nullable(),
    kind: z.enum(alertKinds),
    message: z.string(),
    nick: z.string(),
    /** How long it stays on the picture. */
    seconds: z.number(),
    soundKey: z.string().nullable(),
    volume: z.number()
  })
);

export type QueuedAlert = z.infer<typeof queuedAlertSchema>;
