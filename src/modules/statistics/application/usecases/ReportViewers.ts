import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { IViewerCountRepository } from '../../domain/repositories/IViewerCount.repository';

export class ReportViewers {
  constructor(private readonly viewerCountRepository: IViewerCountRepository) {}

  execute(streamId: StreamId, instanceId: string, viewers: number) {
    return this.viewerCountRepository.report(streamId, instanceId, viewers);
  }
}
