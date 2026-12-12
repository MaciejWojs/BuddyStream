import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { CreateChannel } from './usecases/CreateChannel';

export class ChannelUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  createChannel() {
    return new CreateChannel(this.repositories.channelRepository());
  }
}
