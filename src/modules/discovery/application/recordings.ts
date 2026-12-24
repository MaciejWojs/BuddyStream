import { type IRecordings } from '@/shared/video/IRecordings';

const DAY_MS = 24 * 60 * 60_000;

/** How many of the newest recordings a page shows. */
export const MAX_RECORDINGS = 50;

/** Recordings of the streams that started before this are deleted already, or will be within the day. */
export function getOldestStart({ retentionDays }: IRecordings) {
  return new Date(Date.now() - (retentionDays - 1) * DAY_MS);
}
