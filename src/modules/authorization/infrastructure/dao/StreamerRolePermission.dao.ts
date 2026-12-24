import { and, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { streamerRolePermissions } from '@/infrastructure/db/schema/roles-and-permissions/relation/streamer_role_permissions';

import { IStreamerRolePermissionDao } from './IStreamerRolePermission.dao';

export class StreamerRolePermissionDao implements IStreamerRolePermissionDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async find(streamerRoleId: string, permissionId: string) {
    const [row] = await this.db
      .select({ id: streamerRolePermissions.id })
      .from(streamerRolePermissions)
      .where(
        and(
          eq(streamerRolePermissions.streamer_role_id, streamerRoleId),
          eq(streamerRolePermissions.permission_id, permissionId)
        )
      );
    return row !== undefined;
  }

  async grant(streamerRoleId: string, permissionId: string) {
    const granted = await this.db
      .insert(streamerRolePermissions)
      .values({
        permission_id: permissionId,
        streamer_role_id: streamerRoleId
      })
      .onConflictDoNothing()
      .returning({ id: streamerRolePermissions.id });
    return granted.length > 0;
  }

  async revoke(streamerRoleId: string, permissionId: string) {
    const removed = await this.db
      .delete(streamerRolePermissions)
      .where(
        and(
          eq(streamerRolePermissions.streamer_role_id, streamerRoleId),
          eq(streamerRolePermissions.permission_id, permissionId)
        )
      )
      .returning({ id: streamerRolePermissions.id });
    return removed.length > 0;
  }
}
