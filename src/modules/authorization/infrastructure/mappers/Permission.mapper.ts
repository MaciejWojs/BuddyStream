import { Permission } from '../../domain/entities/Permission';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { PermissionDescription } from '../../domain/value-objects/permissions/PermissionDescription';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { PermissionSelect } from '../dao/IPermission.dao';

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
