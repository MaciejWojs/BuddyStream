import { z } from 'zod';

import { uuidSchema } from '@/shared/scheamas/UUID';

/** What the server pushes to a signed-in user over SSE. `type` becomes the name of the SSE event. */
export const userEventSchema = z.compile(
  z.discriminatedUnion('type', [
    z.object({
      data: z.object({
        // Enough to show „ada is live” without another request.
        owner: z.object({
          avatar_key: z.string().nullable(),
          avatar_placeholder: z.string().nullable(),
          id: uuidSchema,
          username: z.string()
        }),
        startedAt: z.iso.datetime(),
        streamId: uuidSchema,
        title: z.string()
      }),
      id: uuidSchema,
      type: z.literal('stream_started')
    }),
    // TODO: nothing sends this yet. It is the place for rows of the `notifications` table.
    z.object({
      data: z.object({
        createdAt: z.iso.datetime(),
        kind: z.string().min(1),
        payload: z.record(z.string(), z.unknown())
      }),
      id: uuidSchema,
      type: z.literal('notification')
    })
  ])
);

export type UserEvent = z.infer<typeof userEventSchema>;

export interface IUserEvents {
  send(userIds: string[], event: UserEvent): void;
}
