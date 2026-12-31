import { type WireAlertQueue } from '@/modules/alerts/api/wireAlertQueue';

import { type ImageContext } from '../media/imageJobs';

/**
 * What the server pushes over SSE to a signed-in user, or to the pages that they have in OBS. `type` becomes the name
 * of the SSE event.
 */
export type UserEvent =
  | { data: { html: string }; id: string; type: 'alert' }
  | { data: Record<string, never>; id: string; type: 'alert_skipped' }
  | { data: WireAlertQueue; id: string; type: 'alert_queue' }
  | { data: { html: string; isNew: boolean; isTest: boolean }; id: string; type: 'chat_message' }
  | { data: { body: string; id: string }; id: string; type: 'chat_message_edited' }
  | { data: { id: string }; id: string; type: 'chat_block_lifted' | 'chat_message_removed' }
  | { data: Record<string, never>; id: string; type: 'chat_ended' }
  | {
      /** `null` when the image could not be read. */
      data: { context: ImageContext; image: { key: string; placeholder: string } | null };
      id: string;
      type: 'image_processed';
    }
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
