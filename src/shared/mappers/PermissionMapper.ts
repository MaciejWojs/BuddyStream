import { Permission } from '@/modules/authorization/domain/entities/Permission';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { PermissionDescription } from '@/modules/authorization/domain/value-objects/permissions/PermissionDescription';
import { PermissionId } from '@/modules/authorization/domain/value-objects/permissions/PermissionId';
import { PermissionSelect } from '@/modules/authorization/infrastructure/dao/IPermission.dao';

export class PermissionMapper {
  static toDomain(permission: PermissionSelect): Permission {
    return new Permission(
      new PermissionId(permission.id),
      new PermissionCode(permission.code),
      new PermissionDescription(permission.description),
      permission.created_at,
      permission.updated_at
    );
  }

  static toPersistence(permission: Permission): PermissionSelect {
    return {
      id: permission.id.value,
      code: permission.code.value,
      description: permission.description.value,
      created_at: permission.createdAt,
      updated_at: permission.updatedAt
    };
  }
}
