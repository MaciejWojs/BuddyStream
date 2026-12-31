import { db } from '@/infrastructure/db/client';
import { DomainEvents } from '@/infrastructure/events/DomainEvents';
import { createKeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { loadUseCases } from './useCases';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const ANNOUNCE_EVERY_MS = 10_000;
const RECONNECT_MS = 1_000;

type Data = { announced: { ownerId: string; streamId: string }[]; viewers: { accessToken: string }[] };

const data: Data = await Bun.file(`${import.meta.dir}/data.json`).json();
const announcedAt = new Map<string, number>();
const delivery: number[] = [];
const outages: number[] = [];
let open = 0;
let refused = 0;
const finished = new AbortController();

/** K6 cannot hold an SSE connection and read it at the same time, so this script plays the browsers. */
async function listen(accessToken: string) {
  let lostAt: number | null = null;
  while (!finished.signal.aborted) {
    let connected = false;
    try {
      const response = await fetch(`${BASE_URL}/api/v1/events`, {
        headers: { Cookie: `accessToken=${accessToken}` },
        signal: finished.signal
      });
      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`);
      }
      connected = true;
      open += 1;
      if (lostAt !== null) {
        outages.push(performance.now() - lostAt);
      }
      await read(response.body);
    } catch {
      refused += connected || finished.signal.aborted ? 0 : 1;
    }
    if (connected) {
      open -= 1;
      lostAt = performance.now();
    }
    await Bun.sleep(finished.signal.aborted ? 0 : RECONNECT_MS);
  }
}

async function read(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  let rest = '';
  for await (const chunk of body) {
    const events = (rest + decoder.decode(chunk, { stream: true })).split('\n\n');
    rest = events.pop() ?? '';
    for (const event of events.filter((text) => text.includes('event: stream_started'))) {
      const { streamId } = JSON.parse(event.match(/^data: (.*)$/m)![1]!);
      delivery.push(performance.now() - announcedAt.get(streamId)!);
    }
  }
}

const events = new DomainEvents();
const store = createKeyValueStore(process.env.VALKEY_URL!);
await events.join(store, crypto.randomUUID());
// An event goes to the other instances only when this one listens to it too.
events.onEveryInstance('stream.started', () => {});
const { streams } = loadUseCases(events);

const listeners = data.viewers.map(({ accessToken }) => listen(accessToken));
await Bun.sleep(ANNOUNCE_EVERY_MS);
let expected = 0;
for (const { ownerId, streamId } of data.announced) {
  console.log(`${open} open connections, ${delivery.length} notifications`);
  expected += data.viewers.length;
  const id = new StreamId(streamId);
  await streams.markStreamLive().execute(id, new Date(), new IvsStreamId(`load-${streamId}`));
  announcedAt.set(streamId, performance.now());
  await streams.publishStream().execute(new UserId(ownerId), id);
  await Bun.sleep(ANNOUNCE_EVERY_MS);
}
finished.abort();
await Promise.all(listeners);

const percentile = (values: number[], share: number) =>
  values.toSorted((a, b) => a - b)[Math.max(0, Math.ceil(values.length * share) - 1)]?.toFixed(1) ?? '';
const row = (metric: string, values: number[]) =>
  [metric, values.length, ...[0.5, 0.95, 0.99, 1].map((share) => percentile(values, share))].join(',');
const csv = [
  'metric,count,med,p(95),p(99),max',
  row('notification_delivery', delivery),
  row('notification_outage', outages),
  `notification_expected,${expected},,,,`,
  `connection_refused,${refused},,,,`
].join('\n');
await Bun.write(
  `${import.meta.dir}/results/notifications-${new Date().toISOString().replace(/\W/g, '-')}.csv`,
  `${csv}\n`
);
console.log(`\n${csv}`);
await db.$client.close();
process.exit(0);
