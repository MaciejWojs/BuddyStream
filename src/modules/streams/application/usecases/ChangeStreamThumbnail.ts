import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type ImageUploads } from '@/shared/media/ImageUploads';

import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { findOwnStream } from '../findOwnStream';

/** The thumbnail changes later, in `SaveStreamThumbnail`, when the worker has made its sizes. */
export class ChangeStreamThumbnail {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly imageUploads: ImageUploads
  ) {}

  async execute(ownerId: UserId, streamId: StreamId, image: Blob) {
    const stream = await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);
    const context = { kind: 'thumbnail', streamId: stream.id.value, userId: ownerId.value } as const;
    if (!(await this.imageUploads.accept(image, 'thumbnails', stream.id.value, context))) {
      throw new StreamError('stream.thumbnail.invalid');
    }
  }
}
