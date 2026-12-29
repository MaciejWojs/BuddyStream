import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { GlobalRole } from '../../domain/entities/GlobalRole';
import { Permission } from '../../domain/entities/Permission';
import { StreamerRole } from '../../domain/entities/StreamerRole';
import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { type IGlobalRoleRepository } from '../../domain/repositories/IGlobalRole.repository';
import { type IPermissionRepository } from '../../domain/repositories/IPermission.repository';
import { type IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { PermissionDescription } from '../../domain/value-objects/permissions/PermissionDescription';
import { PermissionId } from '../../domain/value-objects/permissions/PermissionId';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';
import { RoleCode } from '../../domain/value-objects/roles/shared/RoleCode';
import { RoleDescription } from '../../domain/value-objects/roles/shared/RoleDescription';
import { RoleName } from '../../domain/value-objects/roles/shared/RoleName';
import { StreamerRoleId } from '../../domain/value-objects/roles/StreamerRoleId';
import { CreateGlobalRole } from '../use-cases/CreateGlobalRole';
import { CreateStreamerRole } from '../use-cases/CreateStreamerRole';
import { GrantGlobalRolePermission } from '../use-cases/GrantGlobalRolePermission';
import { GrantStreamerRolePermission } from '../use-cases/GrantStreamerRolePermission';

export const PLATFORM_USER_ROLE_NAME = 'user';
export const MODERATOR_ROLE_NAME = 'moderator';

export class AuthorizationSeed {
  private readonly createGlobalRole: CreateGlobalRole;

  private readonly createStreamerRole: CreateStreamerRole;

  private readonly globalRoles: IGlobalRoleRepository;

  private readonly grantGlobalRolePermission: GrantGlobalRolePermission;

  private readonly grantStreamerRolePermission: GrantStreamerRolePermission;

  private readonly permissions: IPermissionRepository;

  private readonly streamerRoles: IStreamerRoleRepository;

  constructor(repositories: IRepositoryFactory) {
    this.createGlobalRole = new CreateGlobalRole(repositories.globalRoleRepository());
    this.createStreamerRole = new CreateStreamerRole(repositories.streamerRoleRepository());
    this.globalRoles = repositories.globalRoleRepository();
    this.grantGlobalRolePermission = new GrantGlobalRolePermission(
      repositories.globalRolePermissionRepository(),
      repositories.globalRoleRepository(),
      repositories.permissionRepository()
    );
    this.grantStreamerRolePermission = new GrantStreamerRolePermission(
      repositories.permissionRepository(),
      repositories.streamerRolePermissionRepository(),
      repositories.streamerRoleRepository()
    );
    this.permissions = repositories.permissionRepository();
    this.streamerRoles = repositories.streamerRoleRepository();
  }

  private async createGlobal(name: string, code: string, description: string) {
    try {
      await this.createGlobalRole.execute(
        new GlobalRole(
          new GlobalRoleId(),
          new RoleName(name),
          new RoleCode(code),
          new RoleDescription(description),
          new Date(),
          null
        )
      );
    } catch (error) {
      this.ignoreExisting(error, 'Global role already exists');
    }
  }

  private async createStreamer(name: string, code: string, description: string) {
    try {
      await this.createStreamerRole.execute(
        new StreamerRole(
          new StreamerRoleId(),
          new RoleName(name),
          new RoleCode(code),
          new RoleDescription(description),
          new Date(),
          null
        )
      );
    } catch (error) {
      this.ignoreExisting(error, 'Streamer role already exists');
    }
  }

  private async ensurePermission(code: string) {
    const permissionCode = new PermissionCode(code);
    const existing = await this.permissions.findByCode(permissionCode);
    if (existing) {
      return existing;
    }

    const created = new Permission(
      new PermissionId(),
      permissionCode,
      new PermissionDescription(null),
      new Date(),
      null
    );
    await this.permissions.save(created);
    return created;
  }

  async execute() {
    await this.createGlobal(
      PLATFORM_USER_ROLE_NAME,
      'platform_user',
      'Platform account. The user broadcasts with this role.'
    );
    await this.createGlobal('admin', 'platform_admin', 'Platform administrator.');
    await this.createStreamer(MODERATOR_ROLE_NAME, 'moderator', 'Channel moderator.');

    const broadcastStart = await this.ensurePermission('broadcast.start');
    const chatBlock = await this.ensurePermission('chat.block');
    const chatDelete = await this.ensurePermission('chat.delete');
    const chatRestore = await this.ensurePermission('chat.restore');
    const streamEnd = await this.ensurePermission('stream.end');
    const userManage = await this.ensurePermission('user.manage');

    await this.grantGlobal('user', broadcastStart);
    await this.grantGlobal('admin', chatBlock);
    await this.grantGlobal('admin', chatDelete);
    await this.grantGlobal('admin', chatRestore);
    await this.grantGlobal('admin', streamEnd);
    await this.grantGlobal('admin', userManage);
    await this.grantStreamer(MODERATOR_ROLE_NAME, chatBlock);
    await this.grantStreamer(MODERATOR_ROLE_NAME, chatDelete);
    await this.grantStreamer(MODERATOR_ROLE_NAME, chatRestore);
  }

  private async grantGlobal(roleName: string, permission: Permission) {
    const role = await this.globalRoles.findByName(roleName);
    if (!role) {
      throw new AuthorizationError('role.global.not_found');
    }

    try {
      await this.grantGlobalRolePermission.execute(role.id, permission.id);
    } catch (error) {
      this.ignoreExisting(error, 'Permission already granted to role');
    }
  }

  private async grantStreamer(roleName: string, permission: Permission) {
    const role = await this.streamerRoles.findByName(roleName);
    if (!role) {
      throw new AuthorizationError('role.streamer.not_found');
    }

    try {
      await this.grantStreamerRolePermission.execute(role.id, permission.id);
    } catch (error) {
      this.ignoreExisting(error, 'Permission already granted to role');
    }
  }

  private ignoreExisting(error: unknown, alreadyExistsMessage: string) {
    if (error instanceof Error && error.message === alreadyExistsMessage) {
      return;
    }
    throw error;
  }
}
