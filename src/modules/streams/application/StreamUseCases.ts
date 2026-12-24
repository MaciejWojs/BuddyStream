import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AnnounceStream } from './usecases/AnnounceStream';
import { CancelStream } from './usecases/CancelStream';
import { ChangeStreamDetails } from './usecases/ChangeStreamDetails';
import { ChangeStreamThumbnail } from './usecases/ChangeStreamThumbnail';
import { CreateStream } from './usecases/CreateStream';
import { GetStream } from './usecases/GetStream';
import { MarkStreamEnded } from './usecases/MarkStreamEnded';
import { MarkStreamLive } from './usecases/MarkStreamLive';
import { SyncLiveStreams } from './usecases/SyncLiveStreams';
import { SyncRecordings } from './usecases/SyncRecordings';

export class StreamUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents
  ) {}

  cancelStream() {
    return new CancelStream(this.repositories.streamRepository(), this.repositories.channelRepository());
  }

  changeStreamDetails() {
    return new ChangeStreamDetails(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.events
    );
  }

  changeStreamThumbnail() {
    return new ChangeStreamThumbnail(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.repositories.mediaStorage(),
      this.events
    );
  }

  createStream() {
    return new CreateStream(this.repositories.streamRepository(), this.repositories.channelRepository());
  }

  getStream() {
    return new GetStream(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.repositories.userRepository(),
      this.repositories.followRepository(),
      this.repositories.viewerCountRepository()
    );
  }

  markStreamLive() {
    return new MarkStreamLive(
      this.repositories.streamRepository(),
      new AnnounceStream(
        this.repositories.channelRepository(),
        this.repositories.followRepository(),
        this.repositories.userRepository(),
        this.events
      )
    );
  }

  syncLiveStreams() {
    const broadcasting = this.repositories.broadcasting();
    return broadcasting
      ? new SyncLiveStreams(
          this.repositories.streamRepository(),
          this.repositories.channelRepository(),
          this.markStreamLive(),
          new MarkStreamEnded(this.repositories.streamRepository(), this.events, !!broadcasting.recordings),
          broadcasting.video
        )
      : undefined;
  }

  syncRecordings() {
    const recordings = this.repositories.broadcasting()?.recordings;
    return (
      recordings &&
      new SyncRecordings(this.repositories.streamRepository(), this.repositories.channelRepository(), recordings)
    );
  }
}
