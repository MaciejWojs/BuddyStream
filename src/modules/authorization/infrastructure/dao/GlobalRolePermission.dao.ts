import { and, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { globalRolePermissions } from '@/infrastructure/db/schema/roles-and-permissions/relation/global_role_permissions';

import { IGlobalRolePermissionDao } from './IGlobalRolePermission.dao';

export class GlobalRolePermissionDao implements IGlobalRolePermissionDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async find(globalRoleId: string, permissionId: string) {
    const [row] = await this.db
      .select({ id: globalRolePermissions.id })
      .from(globalRolePermissions)
      .where(
        and(
          eq(globalRolePermissions.global_role_id, globalRoleId),
          eq(globalRolePermissions.permission_id, permissionId)
        )
      );
    return row !== undefined;
  }

  async grant(globalRoleId: string, permissionId: string) {
    const granted = await this.db
      .insert(globalRolePermissions)
      .values({
        global_role_id: globalRoleId,
        permission_id: permissionId
      })
      .onConflictDoNothing()
      .returning({ id: globalRolePermissions.id });
    return granted.length > 0;
  }

  async listPermissionIds(globalRoleId: string) {
    const rows = await this.db
      .select({ permission_id: globalRolePermissions.permission_id })
      .from(globalRolePermissions)
      .where(eq(globalRolePermissions.global_role_id, globalRoleId));
    return rows.map((row) => row.permission_id);
  }

  async revoke(globalRoleId: string, permissionId: string) {
    const removed = await this.db
      .delete(globalRolePermissions)
      .where(
        and(
          eq(globalRolePermissions.global_role_id, globalRoleId),
          eq(globalRolePermissions.permission_id, permissionId)
        )
      )
      .returning({ id: globalRolePermissions.id });
    return removed.length > 0;
  }
}
