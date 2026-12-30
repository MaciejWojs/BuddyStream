import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { IStreamRepository } from '../../domain/repositories/IStream.repository';
import { StreamId } from '../../domain/value-objects/StreamId';
import { ThumbnailKey } from '../../domain/value-objects/ThumbnailKey';

export class SaveStreamThumbnail {
  constructor(
    private readonly streamRepository: IStreamRepository,
    private readonly events: IDomainEvents
  ) {}

  /** The keys grow with time, so an image that took longer does not replace a newer one. */
  async execute(streamId: StreamId, key: string, placeholder: string) {
    // The stream may have gone live in the meantime.
    const changed = await this.streamRepository.change(streamId, (current) =>
      current.thumbnailKey && current.thumbnailKey.value > key
        ? current
        : current.changeThumbnail(new ThumbnailKey(key), placeholder)
    );
    const isSaved = changed.thumbnailKey?.value === key;
    if (isSaved) {
      await this.events.publish('stream.changed', { appearance: changed.appearance(), streamId });
    }
    return isSaved;
  }
}
