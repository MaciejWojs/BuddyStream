import type { Socket } from 'socket.io';

import { IdError } from '@/shared/domain/errors/IdError';

import { type GetStream } from '../application/usecases/GetStream';
import { StreamError } from '../domain/errors/StreamErrors';
import { StreamId } from '../domain/value-objects/StreamId';
import { streamRoom } from './streamRoom';

/** Adds somebody without an account to the viewers of the stream they have open. */
export async function countGuest(socket: Socket, getStream: Pick<GetStream, 'execute'>) {
  try {
    const { stream } = await getStream.execute(new StreamId(String(socket.handshake.auth.streamId)));
    // Joining after the guest has left would count them forever.
    if (stream.isOnAir && socket.connected) {
      await socket.join(streamRoom(stream.id.value));
      return;
    }
  } catch (error) {
    if (!(error instanceof StreamError || error instanceof IdError)) {
      console.error(error);
    }
  }
  socket.disconnect(true);
}
