import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { LoginUser } from './use-cases/LoginUser';
import { LogoutUser } from './use-cases/LogoutUser';
import { RegenerateAccessToken } from './use-cases/RegenerateAccessToken';
import { RegisterUser } from './use-cases/RegisterUser';

export class AuthUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  loginUser() {
    return new LoginUser(this.repositories.userRepository(), this.repositories.refreshTokenRepository());
  }

  logoutUser() {
    return new LogoutUser(this.repositories.refreshTokenRepository(), this.events);
  }

  regenerateAccessToken() {
    return new RegenerateAccessToken(this.repositories.refreshTokenRepository(), this.repositories.userRepository());
  }

  registerUser() {
    return new RegisterUser(this.repositories);
  }
}
