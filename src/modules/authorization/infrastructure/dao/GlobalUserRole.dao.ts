import { and, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { globalUserRoles } from '@/infrastructure/db/schema/roles-and-permissions/effective-roles/global_user_roles';
import { permissions } from '@/infrastructure/db/schema/roles-and-permissions/permissions';
import { globalRolePermissions } from '@/infrastructure/db/schema/roles-and-permissions/relation/global_role_permissions';

import { IGlobalUserRoleDao } from './IGlobalUserRole.dao';

export class GlobalUserRoleDao implements IGlobalUserRoleDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async grant(userId: string, globalRoleId: string) {
    const granted = await this.db
      .insert(globalUserRoles)
      .values({
        global_role_id: globalRoleId,
        user_id: userId
      })
      .onConflictDoNothing()
      .returning({ id: globalUserRoles.id });
    return granted.length > 0;
  }

  async listPermissionCodes(userId: string) {
    const rows = await this.db
      .selectDistinct({ code: permissions.code })
      .from(globalUserRoles)
      .innerJoin(globalRolePermissions, eq(globalRolePermissions.global_role_id, globalUserRoles.global_role_id))
      .innerJoin(permissions, eq(permissions.id, globalRolePermissions.permission_id))
      .where(eq(globalUserRoles.user_id, userId))
      .orderBy(permissions.code);
    return rows.map((row) => row.code);
  }

  async listRoleIds(userId: string) {
    const rows = await this.db
      .select({ global_role_id: globalUserRoles.global_role_id })
      .from(globalUserRoles)
      .where(eq(globalUserRoles.user_id, userId));
    return rows.map((row) => row.global_role_id);
  }

  async revoke(userId: string, globalRoleId: string) {
    const removed = await this.db
      .delete(globalUserRoles)
      .where(and(eq(globalUserRoles.user_id, userId), eq(globalUserRoles.global_role_id, globalRoleId)))
      .returning({ id: globalUserRoles.id });
    return removed.length > 0;
  }
}
