import { randomUUIDv7 } from 'bun';

import {
  type GlobalRoleInsert,
  type GlobalRoleSelect,
  type IGlobalRoleDao
} from '@/modules/authorization/infrastructure/dao/IGlobalRole.dao';

export class GlobalRoleDaoTest implements IGlobalRoleDao {
  private readonly byCode = new Map<string, GlobalRoleSelect>();

  private readonly byId = new Map<string, GlobalRoleSelect>();

  private readonly byName = new Map<string, GlobalRoleSelect>();

  private copy(row: GlobalRoleSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(globalRole: GlobalRoleInsert) {
    const row = this.materialize(globalRole);
    if (this.byId.has(row.id) || this.byName.has(row.name) || this.byCode.has(row.code)) {
      throw new Error('Failed to create global role');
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

  private materialize(data: GlobalRoleInsert): GlobalRoleSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      name: data.name,
      code: data.code,
      description: data.description ?? null,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  private remember(row: GlobalRoleSelect) {
    this.byId.set(row.id, row);
    this.byName.set(row.name, row);
    this.byCode.set(row.code, row);
  }

  async update(globalRole: GlobalRoleSelect) {
    const current = this.byId.get(globalRole.id);
    if (!current) {
      throw new Error('Failed to update global role');
    }

    const nameTaken = this.byName.get(globalRole.name);
    const codeTaken = this.byCode.get(globalRole.code);
    if ((nameTaken && nameTaken.id !== globalRole.id) || (codeTaken && codeTaken.id !== globalRole.id)) {
      throw new Error('Failed to update global role');
    }

    this.byName.delete(current.name);
    this.byCode.delete(current.code);
    const row = { ...globalRole };
    this.remember(row);
    return { ...row };
  }
}
