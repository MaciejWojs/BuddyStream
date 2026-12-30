import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../AlertKind';
import { QueuedAlert } from '../QueuedAlert';

/** Alerts of each streamer, shown one at a time. One that waits for too long is dropped. */
export interface IAlertQueue {
  add(streamerId: UserId, alert: QueuedAlert): Promise<void>;
  clear(streamerId: UserId): Promise<void>;
  /** Ends the alert that is being shown. False when it is another one. */
  end(streamerId: UserId, alertId: string): Promise<boolean>;
  find(streamerId: UserId): Promise<{ playing: QueuedAlert | null; waiting: QueuedAlert[] }>;
  /** True once in a while for each kind, however many alerts come. */
  letIn(streamerId: UserId, kind: AlertKind): Promise<boolean>;
  remove(streamerId: UserId, alertId: string): Promise<void>;
  /** Takes the first alert, unless another one is being shown. Only one instance gets it. */
  startNext(streamerId: UserId): Promise<QueuedAlert | null>;
}
