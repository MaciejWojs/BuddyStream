import { GlobalRole } from '@/modules/authorization/domain/entities/GlobalRole';
import { Permission } from '@/modules/authorization/domain/entities/Permission';
import { StreamerRole } from '@/modules/authorization/domain/entities/StreamerRole';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { PermissionDescription } from '@/modules/authorization/domain/value-objects/permissions/PermissionDescription';
import { PermissionId } from '@/modules/authorization/domain/value-objects/permissions/PermissionId';
import { GlobalRoleId } from '@/modules/authorization/domain/value-objects/roles/GlobalRoleId';
import { RoleCode } from '@/modules/authorization/domain/value-objects/roles/shared/RoleCode';
import { RoleDescription } from '@/modules/authorization/domain/value-objects/roles/shared/RoleDescription';
import { RoleName } from '@/modules/authorization/domain/value-objects/roles/shared/RoleName';
import { StreamerRoleId } from '@/modules/authorization/domain/value-objects/roles/StreamerRoleId';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

const createdAt = new Date('2026-01-01T00:00:00.000Z');

export function account(username: string, email: string) {
  return new User(
    new UserId(),
    new Username(username),
    new Email(email),
    Password.fromHash('stored-hash'),
    null,
    null,
    createdAt,
    null
  );
}

export function globalRole(name: string, code: string) {
  return new GlobalRole(
    new GlobalRoleId(),
    new RoleName(name),
    new RoleCode(code),
    new RoleDescription(null),
    createdAt,
    null
  );
}

export function permission(code: string) {
  return new Permission(new PermissionId(), new PermissionCode(code), new PermissionDescription(null), createdAt, null);
}

export function streamerRole(name: string, code: string) {
  return new StreamerRole(
    new StreamerRoleId(),
    new RoleName(name),
    new RoleCode(code),
    new RoleDescription(null),
    createdAt,
    null
  );
}
