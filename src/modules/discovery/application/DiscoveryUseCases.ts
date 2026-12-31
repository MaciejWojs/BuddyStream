import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { GetChannelPage } from './usecases/GetChannelPage';
import { GetRecording } from './usecases/GetRecording';
import { ListFollowed } from './usecases/ListFollowed';
import { ListLiveStreams } from './usecases/ListLiveStreams';
import { ListOwnRecordings } from './usecases/ListOwnRecordings';
import { ListRecordings } from './usecases/ListRecordings';
import { Search } from './usecases/Search';

export class DiscoveryUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  getChannelPage() {
    return new GetChannelPage(
      this.repositories.discoveryRepository(),
      this.repositories.viewerCountRepository(),
      this.repositories.broadcasting()?.recordings
    );
  }

  getRecording() {
    return new GetRecording(this.repositories.discoveryRepository(), this.repositories.broadcasting()?.recordings);
  }

  listFollowed() {
    return new ListFollowed(this.repositories.discoveryRepository());
  }

  listLiveStreams() {
    return new ListLiveStreams(this.repositories.discoveryRepository(), this.repositories.viewerCountRepository());
  }

  listOwnRecordings() {
    return new ListOwnRecordings(this.repositories.discoveryRepository(), this.repositories.broadcasting()?.recordings);
  }

  listRecordings() {
    return new ListRecordings(this.repositories.discoveryRepository(), this.repositories.broadcasting()?.recordings);
  }

  search() {
    return new Search(
      this.repositories.discoveryRepository(),
      this.repositories.viewerCountRepository(),
      this.repositories.broadcasting()?.recordings
    );
  }
}
