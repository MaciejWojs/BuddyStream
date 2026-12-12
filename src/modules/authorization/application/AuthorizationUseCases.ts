import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { CreateGlobalRole } from './use-cases/CreateGlobalRole';
import { CreateStreamerRole } from './use-cases/CreateStreamerRole';

export class AuthorizationUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  createGlobalRole() {
    return new CreateGlobalRole(this.repositories.globalRoleRepository());
  }

  createStreamerRole() {
    return new CreateStreamerRole(this.repositories.streamerRoleRepository());
  }
}
