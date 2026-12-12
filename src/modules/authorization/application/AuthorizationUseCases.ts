import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { CreateGlobalRole } from './use-cases/CreateGlobalRole';
import { CreateStreamerRole } from './use-cases/CreateStreamerRole';
import { GrantGlobalRolePermission } from './use-cases/GrantGlobalRolePermission';
import { GrantStreamerRolePermission } from './use-cases/GrantStreamerRolePermission';
import { RevokeGlobalRolePermission } from './use-cases/RevokeGlobalRolePermission';
import { RevokeStreamerRolePermission } from './use-cases/RevokeStreamerRolePermission';

export class AuthorizationUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  createGlobalRole() {
    return new CreateGlobalRole(this.repositories.globalRoleRepository());
  }

  createStreamerRole() {
    return new CreateStreamerRole(this.repositories.streamerRoleRepository());
  }

  grantGlobalRolePermission() {
    return new GrantGlobalRolePermission(
      this.repositories.globalRolePermissionRepository(),
      this.repositories.globalRoleRepository(),
      this.repositories.permissionRepository()
    );
  }

  grantStreamerRolePermission() {
    return new GrantStreamerRolePermission(
      this.repositories.permissionRepository(),
      this.repositories.streamerRolePermissionRepository(),
      this.repositories.streamerRoleRepository()
    );
  }

  revokeGlobalRolePermission() {
    return new RevokeGlobalRolePermission(
      this.repositories.globalRolePermissionRepository(),
      this.repositories.globalRoleRepository(),
      this.repositories.permissionRepository()
    );
  }

  revokeStreamerRolePermission() {
    return new RevokeStreamerRolePermission(
      this.repositories.permissionRepository(),
      this.repositories.streamerRolePermissionRepository(),
      this.repositories.streamerRoleRepository()
    );
  }
}
