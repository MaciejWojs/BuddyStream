import { randomUUIDv7 } from 'bun';

import {
  type IPermissionDao,
  type PermissionInsert,
  type PermissionSelect
} from '@/modules/authorization/infrastructure/dao/IPermission.dao';

export class PermissionDaoTest implements IPermissionDao {
  private readonly byCode = new Map<string, PermissionSelect>();

  private readonly byId = new Map<string, PermissionSelect>();

  private copy(row: PermissionSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(permission: PermissionInsert) {
    const row = this.materialize(permission);
    if (this.byId.has(row.id) || this.byCode.has(row.code)) {
      throw new Error('Failed to create permission');
    }

    this.remember(row);
    return { ...row };
  }

  async findByCode(code: string) {
    return this.copy(this.byCode.get(code));
  }

  async findById(id: string) {
    return this.copy(this.byId.get(id));
  }

  private materialize(data: PermissionInsert): PermissionSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      code: data.code,
      description: data.description ?? null,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  private remember(row: PermissionSelect) {
    this.byId.set(row.id, row);
    this.byCode.set(row.code, row);
  }

  async update(permission: PermissionSelect) {
    const current = this.byId.get(permission.id);
    if (!current) {
      throw new Error('Failed to update permission');
    }

    const codeTaken = this.byCode.get(permission.code);
    if (codeTaken && codeTaken.id !== permission.id) {
      throw new Error('Failed to update permission');
    }

    this.byCode.delete(current.code);
    const row = { ...permission };
    this.remember(row);
    return { ...row };
  }
}
