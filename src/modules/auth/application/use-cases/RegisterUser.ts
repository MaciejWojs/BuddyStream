import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { PLATFORM_USER_ROLE_NAME } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { User } from '@/modules/users/domain/entities/User';
import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { isReservedUsername } from '@/modules/users/domain/reservedUsernames';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

export class RegisterUser {
  constructor(private readonly repositories: IRepositoryFactory) {}

  async execute(email: Email, password: Password, username: Username): Promise<User> {
    if (isReservedUsername(username.value)) {
      throw new UserError('user.username.reserved');
    }
    const role = await this.repositories.globalRoleRepository().findByName(PLATFORM_USER_ROLE_NAME);
    if (!role) {
      throw new AuthorizationError('role.global.not_found');
    }

    const newUser = new User(new UserId(), username, email, password, null, null, new Date(), new Date());
    await this.repositories.transaction(async (repositories) => {
      await repositories.userRepository().save(newUser);
      await repositories.globalUserRoleRepository().grant(newUser.userId, role.id);
    });
    return newUser;
  }
}
