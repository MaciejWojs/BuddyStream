import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { Username } from '@/modules/users/domain/value-objects/Username';

export class FindAlertStreamer {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(username: Username) {
    const user = await this.userRepository.findByUsername(username);
    if (!user) {
      throw new UserError('user.not_found');
    }
    return user.userId;
  }
}
