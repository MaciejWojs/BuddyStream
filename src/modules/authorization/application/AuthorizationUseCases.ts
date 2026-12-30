import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AddModerator } from './use-cases/AddModerator';
import { AssignGlobalRole } from './use-cases/AssignGlobalRole';
import { AssignStreamerRole } from './use-cases/AssignStreamerRole';
import { CreateGlobalRole } from './use-cases/CreateGlobalRole';
import { CreateStreamerRole } from './use-cases/CreateStreamerRole';
import { GetGlobalUserPermission } from './use-cases/GetGlobalUserPermission';
import { GetGlobalUserRoles } from './use-cases/GetGlobalUserRoles';
import { GetStreamerUserPermission } from './use-cases/GetStreamerUserPermission';
import { GetStreamerUserRoles } from './use-cases/GetStreamerUserRoles';
import { GrantGlobalRolePermission } from './use-cases/GrantGlobalRolePermission';
import { GrantStreamerRolePermission } from './use-cases/GrantStreamerRolePermission';
import { ListGlobalPermissions } from './use-cases/ListGlobalPermissions';
import { ListModerators } from './use-cases/ListModerators';
import { RemoveModerator } from './use-cases/RemoveModerator';
import { RequireGlobalPermission } from './use-cases/RequireGlobalPermission';
import { RevokeGlobalRole } from './use-cases/RevokeGlobalRole';
import { RevokeGlobalRolePermission } from './use-cases/RevokeGlobalRolePermission';
import { RevokeStreamerRole } from './use-cases/RevokeStreamerRole';
import { RevokeStreamerRolePermission } from './use-cases/RevokeStreamerRolePermission';

export class AuthorizationUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  addModerator() {
    return new AddModerator(
      this.assignStreamerRole(),
      this.repositories.streamerRoleRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  assignGlobalRole() {
    return new AssignGlobalRole(
      this.repositories.globalRoleRepository(),
      this.repositories.globalUserRoleRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  assignStreamerRole() {
    return new AssignStreamerRole(
      this.repositories.streamerRoleRepository(),
      this.repositories.streamerUserRoleRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  createGlobalRole() {
    return new CreateGlobalRole(this.repositories.globalRoleRepository());
  }

  createStreamerRole() {
    return new CreateStreamerRole(this.repositories.streamerRoleRepository());
  }

  getGlobalUserPermission() {
    return new GetGlobalUserPermission(
      this.getGlobalUserRoles(),
      this.repositories.permissionRepository(),
      this.repositories.globalRolePermissionRepository()
    );
  }

  getGlobalUserRoles() {
    return new GetGlobalUserRoles(
      this.repositories.globalRoleRepository(),
      this.repositories.globalUserRoleRepository()
    );
  }

  getStreamerUserPermission() {
    return new GetStreamerUserPermission(
      this.getStreamerUserRoles(),
      this.repositories.permissionRepository(),
      this.repositories.streamerRolePermissionRepository()
    );
  }

  getStreamerUserRoles() {
    return new GetStreamerUserRoles(
      this.repositories.streamerRoleRepository(),
      this.repositories.streamerUserRoleRepository()
    );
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

  listGlobalPermissions() {
    return new ListGlobalPermissions(
      this.getGlobalUserRoles(),
      this.repositories.permissionRepository(),
      this.repositories.globalRolePermissionRepository()
    );
  }

  listModerators() {
    return new ListModerators(
      this.repositories.streamerRoleRepository(),
      this.repositories.streamerUserRoleRepository()
    );
  }

  removeModerator() {
    return new RemoveModerator(this.revokeStreamerRole(), this.repositories.streamerRoleRepository());
  }

  requireGlobalPermission() {
    return new RequireGlobalPermission(this.getGlobalUserPermission());
  }

  revokeGlobalRole() {
    return new RevokeGlobalRole(
      this.repositories.globalRoleRepository(),
      this.repositories.globalUserRoleRepository(),
      this.repositories.userRepository(),
      this.events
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
      this.repositories.userRepository(),
      this.events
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
