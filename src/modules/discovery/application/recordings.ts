import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type IRecordings } from '@/shared/video/IRecordings';

const DAY_MS = 24 * 60 * 60_000;

export const MAX_RECORDINGS = APP_CONFIG.domain.limits.recordings.max_listed;

/** Recordings of the streams that started before this are deleted already, or will be within the day. */
export function getOldestStart({ retentionDays }: IRecordings) {
  return new Date(Date.now() - (retentionDays - 1) * DAY_MS);
}
