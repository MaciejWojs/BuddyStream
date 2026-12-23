import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { CreateChannel } from './usecases/CreateChannel';
import { GetChannelIngest } from './usecases/GetChannelIngest';
import { ReplaceStreamKey } from './usecases/ReplaceStreamKey';

export class ChannelUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  createChannel() {
    return new CreateChannel(this.repositories.channelRepository(), this.repositories.broadcasting());
  }

  getChannelIngest() {
    return new GetChannelIngest(this.repositories.channelRepository(), this.repositories.broadcasting());
  }

  replaceStreamKey() {
    return new ReplaceStreamKey(this.repositories.channelRepository(), this.repositories.broadcasting());
  }
}
