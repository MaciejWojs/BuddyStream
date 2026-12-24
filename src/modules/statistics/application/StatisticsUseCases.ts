import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { GetLiveStatistics } from './usecases/GetLiveStatistics';
import { GetMonthlyStatistics } from './usecases/GetMonthlyStatistics';
import { ReportViewers } from './usecases/ReportViewers';

export class StatisticsUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  getLiveStatistics() {
    return new GetLiveStatistics(
      this.repositories.channelRepository(),
      this.repositories.streamRepository(),
      this.repositories.statisticsRepository(),
      this.repositories.viewerCountRepository()
    );
  }

  getMonthlyStatistics() {
    return new GetMonthlyStatistics(this.repositories.channelRepository(), this.repositories.statisticsRepository());
  }

  reportViewers() {
    return new ReportViewers(this.repositories.viewerCountRepository());
  }
}
