import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';
import { TakeOffAir } from '@/modules/streams/application/usecases/TakeOffAir';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { BlockUser } from './BlockUser';
import { ChangeAvatar } from './ChangeAvatar';
import { ChangeEmail } from './ChangeEmail';
import { ChangeUsername } from './ChangeUsername';
import { GetUserInformation } from './GetUserInformation';
import { ListBlockedUsers } from './ListBlockedUsers';
import { SaveAvatar } from './SaveAvatar';
import { UnblockUser } from './UnblockUser';

export class UserUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents,
    private readonly requireGlobalPermission: RequireGlobalPermission,
    private readonly takeOffAir: TakeOffAir
  ) {}

  blockUser() {
    return new BlockUser(this.repositories, this.requireGlobalPermission, this.takeOffAir, this.events);
  }

  changeAvatar() {
    return new ChangeAvatar(this.repositories.userRepository(), this.repositories.imageUploads());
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

  listBlockedUsers() {
    return new ListBlockedUsers(this.repositories.userRepository(), this.requireGlobalPermission);
  }

  saveAvatar() {
    return new SaveAvatar(this.repositories.userRepository());
  }

  unblockUser() {
    return new UnblockUser(this.repositories.userRepository(), this.requireGlobalPermission);
  }
}
