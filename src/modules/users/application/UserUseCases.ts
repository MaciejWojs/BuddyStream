import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { ChangeAvatar } from './ChangeAvatar';
import { ChangeEmail } from './ChangeEmail';
import { ChangeUsername } from './ChangeUsername';
import { GetUserInformation } from './GetUserInformation';

export class UserUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  changeAvatar() {
    return new ChangeAvatar(this.repositories.userRepository(), this.repositories.mediaStorage());
  }

  changeEmail() {
    return new ChangeEmail(this.repositories.userRepository());
  }

  changeUsername() {
    return new ChangeUsername(this.repositories.userRepository());
  }

  getUserInformation() {
    return new GetUserInformation(this.repositories.userRepository());
  }
}
