import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { AssignGlobalRole } from './use-cases/AssignGlobalRole';
import { AssignStreamerRole } from './use-cases/AssignStreamerRole';
import { CreateGlobalRole } from './use-cases/CreateGlobalRole';
import { CreateStreamerRole } from './use-cases/CreateStreamerRole';
import { GrantGlobalRolePermission } from './use-cases/GrantGlobalRolePermission';
import { GrantStreamerRolePermission } from './use-cases/GrantStreamerRolePermission';
import { RevokeGlobalRole } from './use-cases/RevokeGlobalRole';
import { RevokeGlobalRolePermission } from './use-cases/RevokeGlobalRolePermission';
import { RevokeStreamerRole } from './use-cases/RevokeStreamerRole';
import { RevokeStreamerRolePermission } from './use-cases/RevokeStreamerRolePermission';

export class AuthorizationUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  assignGlobalRole() {
    return new AssignGlobalRole(
      this.repositories.globalRoleRepository(),
      this.repositories.globalUserRoleRepository(),
      this.repositories.userRepository()
    );
  }

  assignStreamerRole() {
    return new AssignStreamerRole(
      this.repositories.streamerRoleRepository(),
      this.repositories.streamerUserRoleRepository(),
      this.repositories.userRepository()
    );
  }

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

  revokeGlobalRole() {
    return new RevokeGlobalRole(
      this.repositories.globalRoleRepository(),
      this.repositories.globalUserRoleRepository(),
      this.repositories.userRepository()
    );
  }

  revokeGlobalRolePermission() {
    return new RevokeGlobalRolePermission(
      this.repositories.globalRolePermissionRepository(),
      this.repositories.globalRoleRepository(),
      this.repositories.permissionRepository()
    );
  }

  revokeStreamerRole() {
    return new RevokeStreamerRole(
      this.repositories.streamerRoleRepository(),
      this.repositories.streamerUserRoleRepository(),
      this.repositories.userRepository()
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
