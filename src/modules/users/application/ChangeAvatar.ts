import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type ImageSource, isImage, storeImage } from '@/shared/media/encodeImage';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';

import { User } from '../domain/entities/User';
import { UserError } from '../domain/errors/UserErrors';
import { IUserRepository } from '../domain/repositories/IUser.repository';
import { UserId } from '../domain/value-objects/UserId';

const MAX_AVATAR_KEY_LENGTH = APP_CONFIG.database.limits.shared.max_assets_key_length;

export class ChangeAvatar {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly mediaStorage: IMediaStorage
  ) {}

  async execute(userId: UserId, image: ImageSource): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }

    const key = mediaKey('avatars', user.userId.value);
    if (key.length > MAX_AVATAR_KEY_LENGTH) {
      throw new UserError('user.avatar.invalid');
    }

    const isValidImage = await isImage(image);

    if (!isValidImage) {
      throw new UserError('user.avatar.invalid');
    }

    const decoded = new Bun.Image(image);
    let placeholder: string;
    try {
      placeholder = await decoded.placeholder();
    } catch {
      throw new UserError('user.avatar.invalid');
    }

    await storeImage(decoded, this.mediaStorage, key);
    const updated = user.changeAvatarKey(key).changeAvatarPlaceholder(placeholder);
    await this.userRepository.save(updated);
    return updated;
  }
}
