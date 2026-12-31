import { type IDiscoveryDao } from '@/modules/discovery/infrastructure/dao/IDiscovery.dao';
import { type StreamSelect } from '@/modules/streams/infrastructure/dao/IStream.dao';
import { type UserSelect } from '@/modules/users/infrastructure/dao/IUser.dao';

import { type ChannelDaoTest } from '../../channels/dao/Channel.dao.test';
import { type FollowDaoTest } from '../../follows/dao/Follow.dao.test';
import { type StreamDaoTest } from '../../streams/dao/Stream.dao.test';
import { type UserDaoTest } from '../../users/dao/User.dao.test';

export class DiscoveryDaoTest implements IDiscoveryDao {
  constructor(
    private readonly channels: ChannelDaoTest,
    private readonly follows: FollowDaoTest,
    private readonly streams: StreamDaoTest,
    private readonly users: UserDaoTest
  ) {}

  private describe(row: StreamSelect) {
    const channel = this.channels.rows.find(({ id }) => id === row.channel_id)!;
    return {
      ...this.summarize(this.users.rows.find(({ id }) => id === channel.owner_id)!),
      description: row.description,
      id: row.id,
      startedAt: row.published_at,
      thumbnailKey: row.thumbnail_key,
      thumbnailPlaceholder: row.thumbnail_placeholder,
      title: row.title
    };
  }

  async findChannel(username: string) {
    const user = await this.users.findByUsername(username);
    return user ? this.summarize(user) : null;
  }

  async findFollowed(followerId: string) {
    const ids = this.follows.rows.filter((row) => row.follower_id === followerId).map((row) => row.followee_id);
    return this.users.rows
      .filter((row) => ids.includes(row.id))
      .map((row) => this.summarize(row))
      .sort((left, right) => left.owner.username.localeCompare(right.owner.username));
  }

  async findLive() {
    return this.streams.rows
      .filter((row) => row.status === 'live' && row.published_at)
      .map((row) => this.describe(row));
  }

  async findLiveByOwner(ownerId: string) {
    const live = await this.findLive();
    return live.find(({ owner }) => owner.id === ownerId) ?? null;
  }

  async findOwnRecordings(ownerId: string, since: Date) {
    const channel = this.channels.rows.find(({ owner_id }) => owner_id === ownerId);
    return this.streams.rows
      .filter((row) => row.channel_id === channel?.id && row.recording_status && row.started_at! > since)
      .sort((left, right) => right.started_at!.getTime() - left.started_at!.getTime())
      .map((row) => ({
        durationMs: row.duration_ms,
        id: row.id,
        publishedAt: row.recording_published_at,
        startedAt: row.published_at ?? row.started_at!,
        status: row.recording_status,
        thumbnailKey: row.thumbnail_key,
        thumbnailPlaceholder: row.thumbnail_placeholder,
        title: row.title
      }));
  }

  async findRecording(id: string, since: Date, viewerId?: string) {
    const recording = this.selectRecordings(since).find((found) => found.id === id);
    return recording && (recording.isPublic || recording.owner.id === viewerId) ? recording : null;
  }

  async findRecordings({ limit, ownerId, query = '', since }: Parameters<IDiscoveryDao['findRecordings']>[0]) {
    return this.selectRecordings(since)
      .filter(({ isPublic }) => isPublic)
      .filter(({ owner, title }) => contains(title, query) || contains(owner.username, query))
      .filter(({ owner }) => !ownerId || owner.id === ownerId)
      .slice(0, limit);
  }

  async searchChannels(query: string, limit: number) {
    return this.users.rows
      .filter((row) => contains(row.username, query) && this.channels.rows.some(({ owner_id }) => owner_id === row.id))
      .map((row) => this.summarize(row))
      .sort(
        (left, right) => right.followers - left.followers || left.owner.username.localeCompare(right.owner.username)
      )
      .slice(0, limit);
  }

  async searchLive(query: string) {
    const live = await this.findLive();
    return live.filter(({ owner, title }) => contains(title, query) || contains(owner.username, query));
  }

  private selectRecordings(since: Date) {
    return this.streams.rows
      .filter((row) => row.recording_status === 'ready' && row.started_at! > since)
      .sort((left, right) => right.started_at!.getTime() - left.started_at!.getTime())
      .map((row) => ({
        ...this.describe(row),
        durationMs: row.duration_ms,
        isPublic: row.recording_published_at !== null,
        key: row.recording_key,
        startedAt: row.published_at ?? row.started_at
      }));
  }

  private summarize(user: UserSelect) {
    return {
      followers: this.follows.rows.filter((row) => row.followee_id === user.id).length,
      owner: {
        avatarKey: user.avatar_key,
        avatarPlaceholder: user.avatar_placeholder,
        id: user.id,
        username: user.username
      }
    };
  }
}

function contains(text: string, query: string) {
  return text.toLowerCase().includes(query.toLowerCase());
}
