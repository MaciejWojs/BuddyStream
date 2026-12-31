import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar
} from 'drizzle-orm/pg-core';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { recordingStatuses } from '@/modules/streams/domain/value-objects/RecordingStatus';
import { StreamStatus, streamStatuses } from '@/modules/streams/domain/value-objects/StreamStatus';

import { timestamps, uuidv7 } from '../../utilities';
import { channels } from './channels';

const MAX_ASSETS_KEY_LENGTH = APP_CONFIG.database.limits.shared.max_assets_key_length;
const MAX_TITLE_LENGTH = APP_CONFIG.database.limits.streams.max_title_length;
const MAX_DESCRIPTION_LENGTH = APP_CONFIG.database.limits.streams.max_description_length;
const MAX_EXTERNAL_REF_LENGTH = APP_CONFIG.database.limits.streams.max_external_ref_length;

export const streamRecordingStatus = pgEnum('stream_recording_status', recordingStatuses);

const activeStatuses = StreamStatus.ALL.filter((status) => status.isActive).map((status) => `'${status.value}'`);

/** Shared by the index and the queries: PostgreSQL uses a partial index only for the same condition. */
export const isActiveStatus = (status: AnyPgColumn) => sql`${status} in (${sql.raw(activeStatuses.join(', '))})`;

export const streams = pgTable(
  'streams',
  {
    id: uuidv7().primaryKey(),
    channel_id: uuid()
      .notNull()
      .references(() => channels.id, { onDelete: 'restrict' }),
    title: varchar({ length: MAX_TITLE_LENGTH }).default('Untitled Stream').notNull(),
    description: varchar({ length: MAX_DESCRIPTION_LENGTH }).default('Default stream description').notNull(),
    status: text({ enum: streamStatuses }).notNull().default(StreamStatus.READY.value),
    thumbnail_key: varchar({ length: MAX_ASSETS_KEY_LENGTH }),
    thumbnail_placeholder: text(),
    likes_count: bigint({ mode: 'number' }),
    ivs_stream_id: varchar({ length: MAX_EXTERNAL_REF_LENGTH }),
    recording_key: varchar({ length: MAX_EXTERNAL_REF_LENGTH }),
    recording_status: streamRecordingStatus(),
    /** Until then only the owner sees the recording. */
    recording_published_at: timestamp({ withTimezone: true }),
    duration_ms: integer(),
    mediaconvert_job_id: varchar({ length: MAX_EXTERNAL_REF_LENGTH }),
    started_at: timestamp({ withTimezone: true }),
    /** Until then only the owner knows about the stream. */
    published_at: timestamp({ withTimezone: true }),
    ended_at: timestamp({ withTimezone: true }),
    ...timestamps
  },
  (table) => [
    uniqueIndex('streams_one_active_per_channel_idx').on(table.channel_id).where(isActiveStatus(table.status))
  ]
);
