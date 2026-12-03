import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { IChannelRepository } from '@/modules/channels/domain/repositories/IChannel.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';

import { Stream } from '../../domain/entities/Stream';
import { StreamError } from '../../domain/errors/StreamErrors';
import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { ThumbnailKey } from '../../domain/value-objects/ThumbnailKey';

const MAX_THUMBNAIL_KEY_LENGTH = APP_CONFIG.database.limits.shared.max_assets_key_length;

export type ThumbnailImage = {
  bytes: Uint8Array;
  contentType: string;
};

export class ChangeStreamThumbnail {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly mediaStorage: IMediaStorage
  ) {}

  async execute(ownerId: UserId, streamId: StreamId, image: ThumbnailImage): Promise<Stream> {
    const stream = await this.streamRepository.findById(streamId);
    if (!stream) {
      throw new StreamError('stream.not_found');
    }

    const channel = await this.channelRepository.findById(stream.channelId);
    if (!channel || channel.ownerId.value !== ownerId.value) {
      throw new StreamError('stream.channel.not_found');
    }
    if (!image.contentType.startsWith('image/') || image.bytes.byteLength === 0) {
      throw new StreamError('stream.thumbnail.invalid');
    }

    const placeholder = await this.placeholder(image.bytes);
    const key = mediaKey('thumbnails', stream.id.value);
    if (key.length > MAX_THUMBNAIL_KEY_LENGTH) {
      throw new StreamError('stream.thumbnail.invalid');
    }

    await this.mediaStorage.upload({ key, body: image.bytes, contentType: image.contentType });
    const updated = stream.changeThumbnail(new ThumbnailKey(key), placeholder);
    await this.streamRepository.save(updated);
    return updated;
  }

  private async placeholder(bytes: Uint8Array) {
    try {
      return await new Bun.Image(bytes).placeholder();
    } catch {
      throw new StreamError('stream.thumbnail.invalid');
    }
  }
}
