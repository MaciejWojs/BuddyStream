import { User } from '../domain/entities/User';
import { UserError } from '../domain/errors/UserErrors';
import { IUserRepository } from '../domain/repositories/IUser.repository';
import { Email } from '../domain/value-objects/Email';
import { UserId } from '../domain/value-objects/UserId';

export class ChangeEmail {
  constructor(private readonly userRepository: IUserRepository) {}

  // TODO: call only after the new address is verified.
  async execute(userId: UserId, email: Email): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }
    if (user.email.value === email.value) {
      return user;
    }

    const taken = await this.userRepository.findByEmail(email);
    if (taken) {
      throw new UserError('user.email.taken');
    }

    const updated = user.changeEmail(email);
    await this.userRepository.save(updated);
    return updated;
  }
}
