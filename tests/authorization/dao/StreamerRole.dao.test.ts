import { randomUUIDv7 } from 'bun';

import {
  type IStreamerRoleDao,
  type StreamerRoleInsert,
  type StreamerRoleSelect
} from '@/modules/authorization/infrastructure/dao/IStreamerRole.dao';

export class StreamerRoleDaoTest implements IStreamerRoleDao {
  private readonly byCode = new Map<string, StreamerRoleSelect>();

  private readonly byId = new Map<string, StreamerRoleSelect>();

  private readonly byName = new Map<string, StreamerRoleSelect>();

  private copy(row: StreamerRoleSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(streamerRole: StreamerRoleInsert) {
    const row = this.materialize(streamerRole);
    if (this.byId.has(row.id) || this.byName.has(row.name) || this.byCode.has(row.code)) {
      throw new Error('Failed to create streamer role');
    }

    this.remember(row);
    return { ...row };
  }

  async delete(id: string) {
    const current = this.byId.get(id);
    if (!current) {
      return;
    }

    this.byId.delete(id);
    this.byName.delete(current.name);
    this.byCode.delete(current.code);
  }

  async findById(id: string) {
    return this.copy(this.byId.get(id));
  }

  async findByName(name: string) {
    return this.copy(this.byName.get(name));
  }

  private materialize(data: StreamerRoleInsert): StreamerRoleSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      name: data.name,
      code: data.code,
      description: data.description ?? null,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  private remember(row: StreamerRoleSelect) {
    this.byId.set(row.id, row);
    this.byName.set(row.name, row);
    this.byCode.set(row.code, row);
  }

  async update(streamerRole: StreamerRoleSelect) {
    const current = this.byId.get(streamerRole.id);
    if (!current) {
      throw new Error('Failed to update streamer role');
    }

    const nameTaken = this.byName.get(streamerRole.name);
    const codeTaken = this.byCode.get(streamerRole.code);
    if ((nameTaken && nameTaken.id !== streamerRole.id) || (codeTaken && codeTaken.id !== streamerRole.id)) {
      throw new Error('Failed to update streamer role');
    }

    this.byName.delete(current.name);
    this.byCode.delete(current.code);
    const row = { ...streamerRole };
    this.remember(row);
    return { ...row };
  }
}
