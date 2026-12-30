import { type QueuedAlert } from '../domain/QueuedAlert';

const wireAlert = ({ id, kind, nick }: QueuedAlert) => ({ id, kind, nick });

/** What the studio shows about the queue, over HTTP and SSE. */
export function wireAlertQueue({ playing, waiting }: { playing: QueuedAlert | null; waiting: QueuedAlert[] }) {
  return { playing: playing && wireAlert(playing), waiting: waiting.map(wireAlert) };
}

export type WireAlertQueue = ReturnType<typeof wireAlertQueue>;
