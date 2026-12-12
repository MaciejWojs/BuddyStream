import type { ZodType } from 'zod';

type SocketEventSchemas = Record<string, ZodType>;

export type SocketEventMap = {
  ack?: SocketEventSchemas;
  incoming: SocketEventSchemas;
  outgoing: SocketEventSchemas;
};

export type SocketEventDirection = 'ACK' | 'IN' | 'OUT';

export type SocketEventRow = {
  direction: SocketEventDirection;
  name: string;
};

export type ShowSocketEventsOptions = {
  colorize?: boolean;
};

function colorEnabled(): boolean {
  return !('NO_COLOR' in (globalThis.process?.env ?? {}));
}

export function inspectSocketEvents(events: SocketEventMap): SocketEventRow[] {
  const ack = events.ack ?? {};
  const rows: SocketEventRow[] = [];
  for (const name of Object.keys(events.incoming)) {
    rows.push({ direction: 'IN', name });
    if (Object.hasOwn(ack, name)) {
      rows.push({ direction: 'ACK', name });
    }
  }
  for (const name of Object.keys(ack)) {
    if (!Object.hasOwn(events.incoming, name)) {
      rows.push({ direction: 'ACK', name });
    }
  }
  for (const name of Object.keys(events.outgoing)) {
    rows.push({ direction: 'OUT', name });
  }
  return rows;
}

export function showSocketEvents(events: SocketEventMap, opts?: ShowSocketEventsOptions): void {
  const colorize = opts?.colorize ?? colorEnabled();
  const rows = inspectSocketEvents(events);
  const width = rows.reduce((max, row) => Math.max(max, row.direction.length), 0);
  for (const row of rows) {
    const label = colorize ? `\x1b[32m${row.direction}\x1b[0m` : row.direction;
    const pad = ' '.repeat(width - row.direction.length);
    console.log(`${label} ${pad} ${row.name}`);
  }
}
