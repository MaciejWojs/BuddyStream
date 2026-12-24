import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';
import { type ImageSource, isImage, storeImage } from '@/shared/media/encodeImage';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { ThumbnailKey } from '../../domain/value-objects/ThumbnailKey';
import { findOwnStream } from '../findOwnStream';

const MAX_THUMBNAIL_KEY_LENGTH = APP_CONFIG.database.limits.shared.max_assets_key_length;

export class ChangeStreamThumbnail {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly mediaStorage: IMediaStorage,
    private readonly events: IDomainEvents
  ) {}

  async execute(ownerId: UserId, streamId: StreamId, image: ImageSource): Promise<Stream> {
    const stream = await findOwnStream(this.streamRepository, this.channelRepository, ownerId, streamId);
    const key = mediaKey('thumbnails', stream.id.value);
    if (key.length > MAX_THUMBNAIL_KEY_LENGTH) {
      throw new StreamError('stream.thumbnail.invalid');
    }

    const isValidImage = await isImage(image);

    if (!isValidImage) {
      throw new StreamError('stream.thumbnail.invalid');
    }
    const decoded = new Bun.Image(image);
    let placeholder: string;
    try {
      placeholder = await decoded.placeholder();
    } catch {
      throw new StreamError('stream.thumbnail.invalid');
    }
    await storeImage(decoded, this.mediaStorage, key);
    // The stream may have gone live during the upload.
    const changed = await this.streamRepository.change(streamId, (current) =>
      current.changeThumbnail(new ThumbnailKey(key), placeholder)
    );
    await this.events.publish('stream.changed', { appearance: changed.appearance(), streamId });
    return changed;
  }
}
