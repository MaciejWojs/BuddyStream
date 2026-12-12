import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { AssignGlobalRole } from '@/modules/authorization/application/use-cases/AssignGlobalRole';

import { LoginUser } from './use-cases/LoginUser';
import { LogoutUser } from './use-cases/LogoutUser';
import { RegenerateAccessToken } from './use-cases/RegenerateAccessToken';
import { RegisterUser } from './use-cases/RegisterUser';

export class AuthUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  loginUser() {
    return new LoginUser(this.repositories.userRepository(), this.repositories.refreshTokenRepository());
  }

  logoutUser() {
    return new LogoutUser(this.repositories.refreshTokenRepository());
  }

  regenerateAccessToken() {
    return new RegenerateAccessToken(this.repositories.refreshTokenRepository());
  }

  registerUser() {
    return new RegisterUser(
      new AssignGlobalRole(
        this.repositories.globalRoleRepository(),
        this.repositories.globalUserRoleRepository(),
        this.repositories.userRepository()
      ),
      this.repositories.globalRoleRepository(),
      this.repositories.userRepository()
    );
  }
}
