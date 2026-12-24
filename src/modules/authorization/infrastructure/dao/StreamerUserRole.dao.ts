import { and, asc, eq, getColumns } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { streamerUserRoles } from '@/infrastructure/db/schema/roles-and-permissions/effective-roles/streamer_user_roles';
import { users } from '@/infrastructure/db/schema/users';

import { IStreamerUserRoleDao } from './IStreamerUserRole.dao';

export class StreamerUserRoleDao implements IStreamerUserRoleDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async grant(streamerId: string, userId: string, streamerRoleId: string) {
    const granted = await this.db
      .insert(streamerUserRoles)
      .values({
        streamer_id: streamerId,
        streamer_role_id: streamerRoleId,
        user_id: userId
      })
      .onConflictDoNothing()
      .returning({ id: streamerUserRoles.id });
    return granted.length > 0;
  }

  async listRoleIds(streamerId: string, userId: string) {
    const rows = await this.db
      .select({ streamer_role_id: streamerUserRoles.streamer_role_id })
      .from(streamerUserRoles)
      .where(and(eq(streamerUserRoles.streamer_id, streamerId), eq(streamerUserRoles.user_id, userId)));
    return rows.map((row) => row.streamer_role_id);
  }

  async listUsers(streamerId: string, streamerRoleId: string) {
    return this.db
      .select(getColumns(users))
      .from(streamerUserRoles)
      .innerJoin(users, eq(users.id, streamerUserRoles.user_id))
      .where(and(eq(streamerUserRoles.streamer_id, streamerId), eq(streamerUserRoles.streamer_role_id, streamerRoleId)))
      .orderBy(asc(users.username));
  }

  async revoke(streamerId: string, userId: string, streamerRoleId: string) {
    const removed = await this.db
      .delete(streamerUserRoles)
      .where(
        and(
          eq(streamerUserRoles.streamer_id, streamerId),
          eq(streamerUserRoles.user_id, userId),
          eq(streamerUserRoles.streamer_role_id, streamerRoleId)
        )
      )
      .returning({ id: streamerUserRoles.id });
    return removed.length > 0;
  }
}
