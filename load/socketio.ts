import { WebSocket } from 'k6/websockets';

type Handlers = {
  onClose: () => void;
  onConnect: () => void;
  onEvent: (name: string, data: never) => void;
};

/** The part of the Socket.IO protocol that the browser client uses here, because k6 speaks only WebSocket. */
export function connect(baseUrl: string, cookie: string, { onClose, onConnect, onEvent }: Handlers) {
  const url = `${baseUrl.replace(/^http/, 'ws')}/socket.io/?EIO=4&transport=websocket`;
  const socket = new WebSocket(url, null, { headers: { Cookie: cookie } });
  const acks = new Map<number, (payload: never) => void>();
  let lastAck = 0;

  socket.onmessage = (event) => {
    const packet = String(event?.data);
    if (packet.startsWith('0')) {
      socket.send('40');
    } else if (packet === '2') {
      socket.send('3');
    } else if (packet.startsWith('40')) {
      onConnect();
    } else if (packet.startsWith('41') || packet.startsWith('44')) {
      socket.close();
    } else if (packet.startsWith('42')) {
      const [name, payload] = JSON.parse(packet.slice(2));
      onEvent(name, payload as never);
    } else if (packet.startsWith('43')) {
      const start = packet.indexOf('[');
      const id = Number(packet.slice(2, start));
      acks.get(id)?.(JSON.parse(packet.slice(start))[0] as never);
      acks.delete(id);
    }
  };
  socket.onclose = onClose;

  return {
    emit<T>(name: string, data: unknown, ack: (payload: T) => void) {
      if (socket.readyState !== WebSocket.OPEN) {
        return;
      }
      lastAck += 1;
      acks.set(lastAck, ack);
      socket.send(`42${lastAck}${JSON.stringify([name, data])}`);
    }
  };
}
