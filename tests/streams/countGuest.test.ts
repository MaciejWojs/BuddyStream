import { afterEach, expect, it } from 'bun:test';

import { SocketServer } from '@/infrastructure/ws/SocketServer';
import { countGuest } from '@/modules/streams/api/countGuest';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { liveMessage } from '../chat/application/fixtures';

const closing: (() => unknown)[] = [];
afterEach(async () => {
  await Promise.all(closing.splice(0).map((close) => close()));
});

/** A real server, with the messages that the client of Socket.IO would send. */
async function start() {
  const { stream, useCases } = await liveMessage();
  const sockets = new SocketServer({ incoming: {}, outgoing: {} }, async () => true);
  sockets.start(
    () => {},
    (guest) => void countGuest(guest, useCases.streams.getStream()),
    'http://localhost'
  );
  const server = Bun.serve({
    fetch: (request, bun) => sockets.engine.handleRequest(request, bun),
    port: 0,
    websocket: sockets.engine.handler().websocket
  });
  closing.push(() => server.stop(true));

  const watch = async (streamId: string) => {
    const guest = new WebSocket(`ws://localhost:${server.port}/socket.io/?EIO=4&transport=websocket`);
    closing.push(() => guest.close());
    await new Promise((resolve) => guest.addEventListener('message', resolve, { once: true }));
    guest.send(`40/guests,${JSON.stringify({ streamId })}`);
    await Bun.sleep(50);
    return guest;
  };
  return { streamId: stream.id.value, viewers: () => sockets.viewersByRoom(streamRoom('')), watch };
}

it('counts the guests of a stream until they leave', async () => {
  const { streamId, viewers, watch } = await start();
  const guest = await watch(streamId);
  await watch(streamId);
  expect(viewers()).toEqual(new Map([[streamId, 2]]));

  guest.close();
  await Bun.sleep(50);
  expect(viewers()).toEqual(new Map([[streamId, 1]]));
});

it('disconnects a guest without a stream to watch', async () => {
  const { viewers, watch } = await start();
  const guests = [await watch(new StreamId().value), await watch('wrong')];
  expect(guests.map(({ readyState }) => readyState)).toEqual([WebSocket.CLOSED, WebSocket.CLOSED]);
  expect(viewers().size).toBe(0);
});
