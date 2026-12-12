import { PLATFORM_USER_ROLE_NAME } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { AssignGlobalRole } from '@/modules/authorization/application/use-cases/AssignGlobalRole';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { IGlobalRoleRepository } from '@/modules/authorization/domain/repositories/IGlobalRole.repository';
import { User } from '@/modules/users/domain/entities/User';
import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Passord';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

export class RegisterUser {
  constructor(
    private readonly assignGlobalRole: AssignGlobalRole,
    private readonly globalRoleRepository: IGlobalRoleRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(email: Email, password: Password, username: Username): Promise<User> {
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new UserError('user.already_exists');
    }

    const role = await this.globalRoleRepository.findByName(PLATFORM_USER_ROLE_NAME);
    if (!role) {
      throw new AuthorizationError('role.global.not_found');
    }

    const newUser = new User(new UserId(), username, email, password, null, null, new Date(), new Date());
    await this.userRepository.save(newUser);
    await this.assignGlobalRole.execute(newUser.userId, role.id);
    return newUser;
  }
}
