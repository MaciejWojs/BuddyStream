import { IUserRepository } from '../domain/repositories/IUser.repository';
import { UserId } from '../domain/value-objects/UserId';

export class SaveAvatar {
  constructor(private readonly userRepository: IUserRepository) {}

  /** The keys grow with time, so an image that took longer does not replace a newer one. */
  async execute(userId: UserId, key: string, placeholder: string) {
    const user = await this.userRepository.change(userId, (current) =>
      current.avatarKey && current.avatarKey > key
        ? current
        : current.changeAvatarKey(key).changeAvatarPlaceholder(placeholder)
    );
    return user.avatarKey === key;
  }
}
