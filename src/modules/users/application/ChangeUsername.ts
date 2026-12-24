import { User } from '../domain/entities/User';
import { UserError } from '../domain/errors/UserErrors';
import { IUserRepository } from '../domain/repositories/IUser.repository';
import { isReservedUsername } from '../domain/reservedUsernames';
import { UserId } from '../domain/value-objects/UserId';
import { Username } from '../domain/value-objects/Username';

export class ChangeUsername {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(userId: UserId, username: Username): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }
    if (user.username.value === username.value) {
      return user;
    }

    if (isReservedUsername(username.value)) {
      throw new UserError('user.username.reserved');
    }

    const taken = await this.userRepository.findByUsername(username);
    if (taken && taken.userId.value !== userId.value) {
      throw new UserError('user.username.taken');
    }

    return this.userRepository.change(userId, (current) => current.changeUsername(username));
  }
}
