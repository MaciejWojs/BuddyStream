import { and, type AnyColumn, asc, desc, eq, gt, isNotNull, or, type SQL, sql } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { followers } from '@/infrastructure/db/schema/followers';
import { channels } from '@/infrastructure/db/schema/streaming/core/channels';
import { isActiveStatus, streams } from '@/infrastructure/db/schema/streaming/core/streams';
import { users } from '@/infrastructure/db/schema/users';
import { RecordingStatus } from '@/modules/streams/domain/value-objects/RecordingStatus';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';

import { type IDiscoveryDao } from './IDiscovery.dao';

const owner = {
  avatarKey: users.avatar_key,
  avatarPlaceholder: users.avatar_placeholder,
  id: users.id,
  username: users.username
};

// The first condition lets PostgreSQL use the partial index.
const isLive = and(
  isActiveStatus(streams.status),
  eq(streams.status, StreamStatus.LIVE.value),
  isNotNull(streams.published_at)
);

const isPublicRecording = isNotNull(streams.recording_published_at);

// A stream that never was public can still have a public recording.
const recordedFrom = sql<Date>`coalesce(${streams.published_at}, ${streams.started_at})`.mapWith(streams.started_at);

export class DiscoveryDao implements IDiscoveryDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  private countFollowers() {
    return this.db.$count(followers, eq(followers.followee_id, users.id));
  }

  async findChannel(username: string) {
    const [channel] = await this.db
      .select({ followers: this.countFollowers(), owner })
      .from(users)
      .where(eq(sql`lower(${users.username})`, username.toLowerCase()));
    return channel ?? null;
  }

  async findFollowed(followerId: string) {
    const followed = this.db
      .select({ id: followers.followee_id })
      .from(followers)
      .where(eq(followers.follower_id, followerId))
      .as('followed');
    return this.db
      .select({ followers: this.countFollowers(), owner })
      .from(users)
      .innerJoin(followed, eq(followed.id, users.id))
      .orderBy(asc(users.username));
  }

  async findLive() {
    return this.selectLive();
  }

  async findLiveByOwner(ownerId: string) {
    const [stream] = await this.selectLive(eq(channels.owner_id, ownerId));
    return stream ?? null;
  }

  async findOwnRecordings(ownerId: string, since: Date) {
    return this.db
      .select({
        durationMs: streams.duration_ms,
        id: streams.id,
        publishedAt: streams.recording_published_at,
        startedAt: recordedFrom,
        status: streams.recording_status,
        thumbnailKey: streams.thumbnail_key,
        thumbnailPlaceholder: streams.thumbnail_placeholder,
        title: streams.title
      })
      .from(streams)
      .innerJoin(channels, eq(channels.id, streams.channel_id))
      .where(and(eq(channels.owner_id, ownerId), isNotNull(streams.recording_status), gt(streams.started_at, since)))
      .orderBy(desc(streams.started_at));
  }

  async findRecording(id: string, since: Date, viewerId?: string) {
    const isVisible =
      viewerId === undefined ? isPublicRecording : or(isPublicRecording, eq(channels.owner_id, viewerId));
    const [recording] = await this.selectRecordings(since, eq(streams.id, id), isVisible);
    return recording ?? null;
  }

  async findRecordings({ limit, ownerId, query, since }: Parameters<IDiscoveryDao['findRecordings']>[0]) {
    return this.selectRecordings(
      since,
      isPublicRecording,
      ownerId === undefined ? undefined : eq(channels.owner_id, ownerId),
      query === undefined ? undefined : isAbout(query)
    )
      .orderBy(desc(streams.started_at))
      .limit(limit);
  }

  async searchChannels(query: string, limit: number) {
    const count = this.countFollowers();
    return this.db
      .select({ followers: count, owner })
      .from(users)
      .innerJoin(channels, eq(channels.owner_id, users.id))
      .where(contains(users.username, query))
      .orderBy(desc(count), asc(users.username))
      .limit(limit);
  }

  async searchLive(query: string) {
    return this.selectLive(isAbout(query));
  }

  private selectLive(condition?: SQL) {
    return this.db
      .select(this.streamFields())
      .from(streams)
      .innerJoin(channels, eq(channels.id, streams.channel_id))
      .innerJoin(users, eq(users.id, channels.owner_id))
      .where(and(isLive, condition));
  }

  private selectRecordings(since: Date, ...conditions: (SQL | undefined)[]) {
    return this.db
      .select({
        ...this.streamFields(),
        durationMs: streams.duration_ms,
        key: streams.recording_key,
        startedAt: recordedFrom
      })
      .from(streams)
      .innerJoin(channels, eq(channels.id, streams.channel_id))
      .innerJoin(users, eq(users.id, channels.owner_id))
      .where(
        and(eq(streams.recording_status, RecordingStatus.READY.value), gt(streams.started_at, since), ...conditions)
      );
  }

  private streamFields() {
    return {
      description: streams.description,
      followers: this.countFollowers(),
      id: streams.id,
      owner,
      startedAt: streams.published_at,
      thumbnailKey: streams.thumbnail_key,
      thumbnailPlaceholder: streams.thumbnail_placeholder,
      title: streams.title
    };
  }
}

function isAbout(query: string) {
  return or(contains(streams.title, query), contains(users.username, query));
}

/** Ignores the case. With the locale of the database, `C` in the cluster, that would leave out Polish letters. */
function contains(column: AnyColumn, query: string) {
  const pattern = `%${query.replaceAll(/[\\%_]/g, String.raw`\$&`)}%`;
  return sql`${column} collate "und-x-icu" ilike ${pattern}`;
}
