import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { ChangeStreamThumbnail } from './usecases/ChangeStreamThumbnail';
import { CreateStream } from './usecases/CreateStream';
import { MarkStreamLive } from './usecases/MarkStreamLive';

export class StreamUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  changeStreamThumbnail() {
    return new ChangeStreamThumbnail(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.repositories.mediaStorage()
    );
  }

  createStream() {
    return new CreateStream(this.repositories.streamRepository(), this.repositories.channelRepository());
  }

  markStreamLive() {
    return new MarkStreamLive(this.repositories.streamRepository());
  }
}
