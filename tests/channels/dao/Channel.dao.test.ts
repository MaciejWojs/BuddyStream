import { randomUUIDv7 } from 'bun';

import {
  type ChannelInsert,
  type ChannelSelect,
  IChannelDao
} from '@/modules/channels/infrastructure/dao/IChannel.dao';

export class ChannelDaoTest implements IChannelDao {
  private readonly byArn = new Map<string, ChannelSelect>();

  private readonly byId = new Map<string, ChannelSelect>();

  private readonly byOwner = new Map<string, ChannelSelect>();

  readonly rows: ChannelSelect[] = [];

  async change(id: string, decide: (channel: ChannelSelect) => Promise<ChannelSelect>) {
    const row = this.byId.get(id);
    return row ? { ...Object.assign(row, await decide({ ...row })) } : null;
  }

  private copy(row: ChannelSelect | undefined) {
    return row ? { ...row } : null;
  }

  async findById(id: string) {
    return this.copy(this.byId.get(id));
  }

  async findByIds(ids: string[]) {
    return this.rows.filter((row) => ids.includes(row.id)).map((row) => ({ ...row }));
  }

  async findByIdsOrArns(ids: string[], arns: string[]) {
    return this.rows
      .filter((row) => ids.includes(row.id) || arns.includes(row.ivs_arn ?? ''))
      .map((row) => ({ ...row }));
  }

  async findByOwnerId(ownerId: string) {
    return this.copy(this.byOwner.get(ownerId));
  }

  private materialize(data: ChannelInsert): ChannelSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      owner_id: data.owner_id,
      ivs_arn: data.ivs_arn ?? null,
      ingest_endpoint: data.ingest_endpoint ?? null,
      playback_url: data.playback_url ?? null,
      stream_key_encrypted: data.stream_key_encrypted ?? null,
      publishes_recordings: data.publishes_recordings ?? false,
      publishes_streams: data.publishes_streams ?? false,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  async save(channel: ChannelInsert) {
    const row = this.materialize(channel);
    const arnTaken = row.ivs_arn !== null && this.byArn.has(row.ivs_arn);
    if (this.byId.has(row.id) || this.byOwner.has(row.owner_id) || arnTaken) {
      return null;
    }

    this.rows.push(row);
    this.byId.set(row.id, row);
    this.byOwner.set(row.owner_id, row);
    if (row.ivs_arn !== null) {
      this.byArn.set(row.ivs_arn, row);
    }
    return { ...row };
  }
}
