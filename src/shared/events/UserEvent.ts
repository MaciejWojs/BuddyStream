/** What the server pushes to a signed-in user over SSE. `type` becomes the name of the SSE event. */
export type UserEvent =
  // TODO: nothing sends this yet. It is the place for rows of the `notifications` table.
  | {
      data: { createdAt: string; kind: string; payload: Record<string, unknown> };
      id: string;
      type: 'notification';
    }
  | {
      data: {
        // Enough to show „ada is live” without another request.
        owner: { avatar_key: string | null; avatar_placeholder: string | null; id: string; username: string };
        startedAt: string;
        streamId: string;
        title: string;
      };
      id: string;
      type: 'stream_started';
    };
