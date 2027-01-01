import { expect, it } from 'bun:test';

import { startViewerReports } from '@/bootstrap/startViewerReports';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { appTest } from '../../appTestContext';

it('reports the viewers in the room of every stream', async () => {
  const { repositories, useCases } = appTest();
  const streamId = new StreamId();
  const viewersByRoom = (prefix: string) => {
    expect(prefix).toBe(streamRoom(''));
    return new Map([[streamId.value, 2]]);
  };

  const reports = startViewerReports({ viewersByRoom }, useCases.statistics.reportViewers());
  await Bun.sleep(5);
  reports.stop();

  expect(await repositories.viewerCountRepository().count(streamId)).toBe(2);
});
