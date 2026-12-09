import type { SocketServer } from './SocketServer';

let current: SocketServer | null = null;
let publishSessionEnd: ((sessionId: string) => void) | null = null;

export function bindSessionEnd(publish: (sessionId: string) => void): void {
  publishSessionEnd = publish;
}

export function bindSocketServer(server: SocketServer): void {
  current = server;
}

export function disconnectSignedInSession(sessionId: string): void {
  current?.disconnectSession(sessionId);
  publishSessionEnd?.(sessionId);
}
