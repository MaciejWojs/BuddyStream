import { and, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { globalUserRoles } from '@/infrastructure/db/schema/roles-and-permissions/effective-roles/global_user_roles';

import { IGlobalUserRoleDao } from './IGlobalUserRole.dao';

export class GlobalUserRoleDao implements IGlobalUserRoleDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async find(userId: string, globalRoleId: string) {
    const [row] = await this.db
      .select({ id: globalUserRoles.id })
      .from(globalUserRoles)
      .where(and(eq(globalUserRoles.user_id, userId), eq(globalUserRoles.global_role_id, globalRoleId)));
    return row !== undefined;
  }

  async grant(userId: string, globalRoleId: string) {
    await this.db.insert(globalUserRoles).values({
      global_role_id: globalRoleId,
      user_id: userId
    });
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
