import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const STORED_MS = APP_CONFIG.domain.limits.notifications.stored_seconds * 1_000;

/** Older notifications are not shown, and the next stream that starts deletes them. */
export function oldestStored() {
  return new Date(Date.now() - STORED_MS);
}
