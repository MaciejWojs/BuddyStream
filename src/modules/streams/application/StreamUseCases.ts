import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';
import { ReplaceStreamKey } from '@/modules/channels/application/usecases/ReplaceStreamKey';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AnnounceStream } from './usecases/AnnounceStream';
import { CancelStream } from './usecases/CancelStream';
import { ChangeRecordingVisibility } from './usecases/ChangeRecordingVisibility';
import { ChangeStreamDetails } from './usecases/ChangeStreamDetails';
import { ChangeStreamThumbnail } from './usecases/ChangeStreamThumbnail';
import { CreateStream } from './usecases/CreateStream';
import { DeleteRecording } from './usecases/DeleteRecording';
import { EndStream } from './usecases/EndStream';
import { GetStream } from './usecases/GetStream';
import { KeepPrivate } from './usecases/KeepPrivate';
import { MarkStreamEnded } from './usecases/MarkStreamEnded';
import { MarkStreamLive } from './usecases/MarkStreamLive';
import { PublishReadyRecording } from './usecases/PublishReadyRecording';
import { PublishStartedStream } from './usecases/PublishStartedStream';
import { PublishStream } from './usecases/PublishStream';
import { SaveStreamThumbnail } from './usecases/SaveStreamThumbnail';
import { StartStream } from './usecases/StartStream';
import { SyncLiveStreams } from './usecases/SyncLiveStreams';
import { SyncRecordings } from './usecases/SyncRecordings';
import { TakeOffAir } from './usecases/TakeOffAir';

export class StreamUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents,
    private readonly requireGlobalPermission: RequireGlobalPermission
  ) {}

  private announceStream() {
    return new AnnounceStream(
      this.repositories.channelRepository(),
      this.repositories.notificationRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  cancelStream() {
    return new CancelStream(this.repositories.streamRepository(), this.repositories.channelRepository());
  }

  changeRecordingVisibility() {
    return new ChangeRecordingVisibility(this.repositories.streamRepository(), this.repositories.channelRepository());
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
      this.repositories.imageUploads()
    );
  }

  saveStreamThumbnail() {
    return new SaveStreamThumbnail(this.repositories.streamRepository(), this.events);
  }

  createStream() {
    return new CreateStream(this.repositories.streamRepository(), this.repositories.channelRepository());
  }

  deleteRecording() {
    return new DeleteRecording(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.repositories.broadcasting()?.recordings
    );
  }

  endStream() {
    return new EndStream(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.requireGlobalPermission,
      this.takeOffAir()
    );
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

  private markStreamEnded() {
    const recorded = !!this.repositories.broadcasting()?.recordings;
    return new MarkStreamEnded(this.repositories.streamRepository(), this.events, recorded);
  }

  markStreamLive() {
    return new MarkStreamLive(this.repositories.streamRepository());
  }

  publishStream() {
    return new PublishStream(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.announceStream()
    );
  }

  syncLiveStreams() {
    const broadcasting = this.repositories.broadcasting();
    return broadcasting
      ? new SyncLiveStreams(
          this.repositories.streamRepository(),
          this.repositories.channelRepository(),
          new StartStream(
            this.repositories.streamRepository(),
            this.markStreamLive(),
            this.repositories.userRepository(),
            new PublishStartedStream(this.repositories.streamRepository(), this.announceStream()),
            new KeepPrivate()
          ),
          this.markStreamEnded(),
          this.takeOffAir(),
          broadcasting.video
        )
      : undefined;
  }

  syncRecordings() {
    const recordings = this.repositories.broadcasting()?.recordings;
    return (
      recordings &&
      new SyncRecordings(
        this.repositories.streamRepository(),
        this.repositories.channelRepository(),
        recordings,
        new PublishReadyRecording(this.repositories.streamRepository()),
        new KeepPrivate()
      )
    );
  }

  takeOffAir() {
    return new TakeOffAir(
      this.repositories.streamRepository(),
      new ReplaceStreamKey(this.repositories.channelRepository(), this.repositories.broadcasting()),
      this.markStreamEnded(),
      this.repositories.broadcasting()
    );
  }
}
