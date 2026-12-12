import { eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { permissions } from '@/infrastructure/db/schema/roles-and-permissions/permissions';

import { IPermissionDao, PermissionInsert, PermissionSelect } from './IPermission.dao';

export class PermissionDao implements IPermissionDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async create(newPermission: PermissionInsert) {
    const [permission] = await this.db.insert(permissions).values(newPermission).returning();
    if (!permission) {
      throw new Error('Failed to create permission');
    }
    return permission;
  }

  async findByCode(code: string) {
    const [permission] = await this.db.select().from(permissions).where(eq(permissions.code, code));
    return permission ?? null;
  }

  async findById(id: string) {
    const [permission] = await this.db.select().from(permissions).where(eq(permissions.id, id));
    return permission ?? null;
  }

  async update(permission: PermissionSelect) {
    const [updatedPermission] = await this.db
      .update(permissions)
      .set(permission)
      .where(eq(permissions.id, permission.id))
      .returning();
    if (!updatedPermission) {
      throw new Error('Failed to update permission');
    }
    return updatedPermission;
  }
}
