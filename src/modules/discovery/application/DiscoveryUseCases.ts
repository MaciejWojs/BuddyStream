import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { GetChannelPage } from './usecases/GetChannelPage';
import { ListFollowed } from './usecases/ListFollowed';
import { ListLiveStreams } from './usecases/ListLiveStreams';
import { Search } from './usecases/Search';

export class DiscoveryUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  getChannelPage() {
    return new GetChannelPage(this.repositories.discoveryRepository(), this.repositories.viewerCountRepository());
  }

  listFollowed() {
    return new ListFollowed(this.repositories.discoveryRepository());
  }

  listLiveStreams() {
    return new ListLiveStreams(this.repositories.discoveryRepository(), this.repositories.viewerCountRepository());
  }

  search() {
    return new Search(this.repositories.discoveryRepository(), this.repositories.viewerCountRepository());
  }
}
