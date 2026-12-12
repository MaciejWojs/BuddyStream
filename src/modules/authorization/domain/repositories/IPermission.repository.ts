import { Permission } from '../entities/Permission';
import { PermissionId } from '../value-objects/permissions/PermissionId';

export interface IPermissionRepository {
  findById(id: PermissionId): Promise<Permission | null>;
  save(permission: Permission): Promise<void>;
}
