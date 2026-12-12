import { permissions } from '@/infrastructure/db/schema/roles-and-permissions/permissions';

export type PermissionSelect = typeof permissions.$inferSelect;
export type PermissionInsert = typeof permissions.$inferInsert;

export interface IPermissionDao {
  findById(id: string): Promise<PermissionSelect | null>;
  findByCode(code: string): Promise<PermissionSelect | null>;
  create(permission: PermissionInsert): Promise<PermissionSelect>;
  update(permission: PermissionSelect): Promise<PermissionSelect>;
}
