import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { ChangePublishing } from './usecases/ChangePublishing';
import { CreateChannel } from './usecases/CreateChannel';
import { GetChannelIngest } from './usecases/GetChannelIngest';
import { GetOwnChannel } from './usecases/GetOwnChannel';
import { ReplaceStreamKey } from './usecases/ReplaceStreamKey';

export class ChannelUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  changePublishing() {
    return new ChangePublishing(this.repositories.channelRepository());
  }

  createChannel() {
    return new CreateChannel(this.repositories.channelRepository(), this.repositories.broadcasting());
  }

  getChannelIngest() {
    return new GetChannelIngest(this.repositories.channelRepository(), this.repositories.broadcasting());
  }

  getOwnChannel() {
    return new GetOwnChannel(this.repositories.channelRepository(), this.repositories.streamRepository());
  }

  replaceStreamKey() {
    return new ReplaceStreamKey(this.repositories.channelRepository(), this.repositories.broadcasting());
  }
}
