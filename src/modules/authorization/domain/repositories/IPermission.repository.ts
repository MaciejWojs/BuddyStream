import { Permission } from '../entities/Permission';
import { PermissionCode } from '../value-objects/permissions/PermissionCode';
import { PermissionId } from '../value-objects/permissions/PermissionId';

export interface IPermissionRepository {
  findByCode(code: PermissionCode): Promise<Permission | null>;
  findById(id: PermissionId): Promise<Permission | null>;
  save(permission: Permission): Promise<void>;
}
