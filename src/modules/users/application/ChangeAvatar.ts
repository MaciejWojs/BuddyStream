import { type ImageUploads } from '@/shared/media/ImageUploads';

import { UserError } from '../domain/errors/UserErrors';
import { IUserRepository } from '../domain/repositories/IUser.repository';
import { UserId } from '../domain/value-objects/UserId';

/** The avatar changes later, in `SaveAvatar`, when the worker has made its sizes. */
export class ChangeAvatar {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly imageUploads: ImageUploads
  ) {}

  async execute(userId: UserId, image: Blob) {
    if (!(await this.userRepository.findById(userId))) {
      throw new UserError('user.not_found');
    }
    if (!(await this.imageUploads.accept(image, 'avatars', userId.value, { kind: 'avatar', userId: userId.value }))) {
      throw new UserError('user.avatar.invalid');
    }
  }
}
