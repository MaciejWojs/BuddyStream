import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';

import { User } from '../domain/entities/User';
import { UserError } from '../domain/errors/UserErrors';
import { IUserRepository } from '../domain/repositories/IUser.repository';
import { UserId } from '../domain/value-objects/UserId';

const MAX_AVATAR_KEY_LENGTH = APP_CONFIG.database.limits.shared.max_assets_key_length;

export type AvatarImage = {
  bytes: Uint8Array;
  contentType: string;
};

export class ChangeAvatar {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly mediaStorage: IMediaStorage
  ) {}

  async execute(userId: UserId, image: AvatarImage): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }
    if (!image.contentType.startsWith('image/') || image.bytes.byteLength === 0) {
      throw new UserError('user.avatar.invalid');
    }

    const placeholder = await this.placeholder(image.bytes);
    const key = mediaKey('avatars', user.userId.value);
    if (key.length > MAX_AVATAR_KEY_LENGTH) {
      throw new UserError('user.avatar.invalid');
    }

    await this.mediaStorage.upload({ key, body: image.bytes, contentType: image.contentType });
    const updated = user.changeAvatarKey(key).changeAvatarPlaceholder(placeholder);
    await this.userRepository.save(updated);
    return updated;
  }

  private async placeholder(bytes: Uint8Array) {
    try {
      return await new Bun.Image(bytes).placeholder();
    } catch {
      throw new UserError('user.avatar.invalid');
    }
  }
}
