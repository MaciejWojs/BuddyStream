import { AsyncLocalStorage } from 'node:async_hooks';

import { Server as Engine } from '@socket.io/bun-engine';
import { verify } from 'hono/jwt';
import { Server, type Socket } from 'socket.io';
import type { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { accessTokenClaimsSchema } from './accessTokenClaims';
import { AccessTokenMiddleware } from './middleware/AccessTokenMiddleware';
import { EventValidatorMiddleware } from './middleware/EventValidatorMiddleware';

declare module 'socket.io' {
  interface SocketData {
    accessExpiresAt: number;
    sessionId: string;
    userId: string;
  }
}

type EventSchemas<Incoming extends Record<string, z.ZodType>, Outgoing extends Record<string, z.ZodType>> = {
  incoming: Incoming;
  outgoing: Outgoing;
};

/** For people without an account. Nothing they send is handled. */
const GUESTS = '/guests';

export type SocketAck = (payload: Record<string, unknown>) => void;

export type AccessTokenReplacement = 'extended' | 'inactive' | 'invalid';

type IncomingHandler<Schema extends z.ZodType> = (data: z.infer<Schema>, ack?: SocketAck) => Promise<void> | void;

/** `code` is `ok` or the code of the error that the client got. */
type Handled = (event: string, code: string, milliseconds: number) => void;

type UntypedSocket = {
  emit(event: string, data: unknown): void;
  on(event: string, handler: (data: unknown, ack?: unknown) => void): void;
};

export class SocketServer<
  Incoming extends Record<string, z.ZodType> = Record<string, z.ZodType>,
  Outgoing extends Record<string, z.ZodType> = Record<string, z.ZodType>
> {
  private bunEngine: Engine | null = null;

  private closed = false;

  private readonly expiryTimers = new WeakMap<Socket, ReturnType<typeof setTimeout>>();

  private io: Server | null = null;

  private readonly sender = new AsyncLocalStorage<Socket>();

  private readonly socketsBySession = new Map<string, Set<Socket>>();

  constructor(
    private readonly events: EventSchemas<Incoming, Outgoing>,
    private readonly sessionActive: (sessionId: string) => Promise<boolean>,
    private readonly handled: Handled = () => {}
  ) {}

  private armExpiry(socket: Socket): void {
    const pending = this.expiryTimers.get(socket);
    if (pending) {
      clearTimeout(pending);
    }
    const delay = socket.data.accessExpiresAt * 1000 - Date.now();
    if (delay <= 0) {
      socket.disconnect(true);
      return;
    }
    const timer = setTimeout(() => {
      socket.disconnect(true);
    }, delay);
    timer.unref();
    this.expiryTimers.set(socket, timer);
  }

  attach(socket: Socket): void {
    this.track(socket);
    socket.on('disconnect', () => {
      this.forget(socket);
    });
    this.armExpiry(socket);
  }

  close(): void {
    this.closed = true;
    void this.io?.close();
  }

  get connections() {
    return this.io?.sockets.sockets.size ?? 0;
  }

  disconnectSession(sessionId: string): void {
    const sockets = this.socketsBySession.get(sessionId);
    if (!sockets) {
      return;
    }
    const open = [...sockets];
    for (const socket of open) {
      socket.disconnect(true);
    }
  }

  emit<K extends keyof Outgoing & string>(socket: Socket, event: K, data: z.infer<Outgoing[K]>): void {
    const payload = this.outgoingPayload(event, data);
    if (!payload) {
      return;
    }
    (socket as unknown as UntypedSocket).emit(event, payload.data);
  }

  /**
   * Reaches only the clients of this instance, without the socket that asked for the change: it gets an
   * acknowledgement.
   */
  emitToRoom<K extends keyof Outgoing & string>(room: string, event: K, data: z.infer<Outgoing[K]>): void {
    if (this.closed) {
      return;
    }
    const payload = this.outgoingPayload(event, data);
    if (!payload) {
      return;
    }
    const target = this.sender.getStore() ?? this.io;
    if (!target) {
      throw new Error('Socket.IO has not been initialized');
    }
    (target.to(room) as unknown as UntypedSocket).emit(event, payload.data);
  }

  /** Reaches the user in the room, in every tab, but only on this instance. */
  emitToUser<K extends keyof Outgoing & string>(userId: string, room: string, event: K, data: z.infer<Outgoing[K]>) {
    for (const socket of this.io?.sockets.sockets.values() ?? []) {
      if (socket.data.userId === userId && socket.rooms.has(room)) {
        this.emit(socket, event, data);
      }
    }
  }

  get engine(): Engine {
    if (!this.bunEngine) {
      throw new Error('Socket engine has not been initialized');
    }
    return this.bunEngine;
  }

  private forget(socket: Socket): void {
    const pending = this.expiryTimers.get(socket);
    if (pending) {
      clearTimeout(pending);
      this.expiryTimers.delete(socket);
    }
    const sockets = this.socketsBySession.get(socket.data.sessionId);
    if (!sockets) {
      return;
    }
    sockets.delete(socket);
    if (sockets.size === 0) {
      this.socketsBySession.delete(socket.data.sessionId);
    }
  }

  hasSession(socket: Socket): boolean {
    if (this.closed) {
      return false;
    }
    return socket.data.accessExpiresAt * 1000 > Date.now();
  }

  isClosed(): boolean {
    return this.closed;
  }

  on<K extends keyof Incoming & string>(socket: Socket, event: K, handler: IncomingHandler<Incoming[K]>): void {
    (socket as unknown as UntypedSocket).on(event, (data, ack) => {
      const startedAt = performance.now();
      let code = 'ok';
      const reply: SocketAck = (payload) => {
        if (typeof payload.code === 'string') {
          code = payload.code;
        }
        if (typeof ack === 'function') {
          (ack as SocketAck)(payload);
        }
      };
      void this.sender.run(socket, async () => {
        await handler(data as z.infer<Incoming[K]>, reply);
        this.handled(event, code, performance.now() - startedAt);
      });
    });
  }

  private outgoingPayload(event: string, data: unknown): { data: unknown } | undefined {
    if (!Object.hasOwn(this.events.outgoing, event)) {
      console.error(`Rejected outgoing socket event ${event}`);
      return undefined;
    }
    const schema = this.events.outgoing[event as keyof Outgoing];
    const result = schema?.safeParse(data);
    if (!result?.success) {
      console.error(`Rejected outgoing socket event ${event}`);
      return undefined;
    }
    return { data: result.data };
  }

  async replaceAccessToken(socket: Socket, accessToken: string): Promise<AccessTokenReplacement> {
    try {
      const payload = await verify(
        accessToken,
        EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET'),
        APP_CONFIG.security.jwt_algorithm
      );
      const claims = accessTokenClaimsSchema.safeParse(payload);
      if (!claims.success) {
        return 'invalid';
      }
      const sessionId = new RefreshTokenId(claims.data.sid).value;
      if (new UserId(claims.data.sub).value !== socket.data.userId || claims.data.exp * 1000 <= Date.now()) {
        return 'invalid';
      }
      let active = false;
      try {
        active = await this.sessionActive(sessionId);
      } catch (error) {
        console.error(error);
        return 'invalid';
      }
      if (!active) {
        return 'inactive';
      }
      if (sessionId !== socket.data.sessionId) {
        this.forget(socket);
        socket.data.sessionId = sessionId;
        this.track(socket);
      }
      socket.data.accessExpiresAt = claims.data.exp;
      this.armExpiry(socket);
      return 'extended';
    } catch {
      return 'invalid';
    }
  }

  start(onConnection: (socket: Socket) => void, onGuest: (socket: Socket) => void, origin: string): void {
    const cors = {
      credentials: true,
      origin
    };
    const io = new Server({ cors });
    const engine = new Engine({ cors });
    io.bind(engine);
    this.io = io;
    this.bunEngine = engine;

    const accessToken = new AccessTokenMiddleware(this.sessionActive);
    io.use((...args) => {
      accessToken.use(...args);
    });

    const validator = new EventValidatorMiddleware(this.events.incoming);
    io.on('connection', (socket) => {
      this.attach(socket);
      socket.use((...args) => {
        validator.use(...args);
      });
      onConnection(socket);
    });
    io.of(GUESTS).on('connection', onGuest);
  }

  private track(socket: Socket): void {
    const sockets = this.socketsBySession.get(socket.data.sessionId) ?? new Set<Socket>();
    sockets.add(socket);
    this.socketsBySession.set(socket.data.sessionId, sockets);
  }

  /** The users on this instance in the rooms with the given prefix, by the rest of the name of the room. */
  usersByRoom(prefix: string): Map<string, Set<string>> {
    const users = new Map<string, Set<string>>();
    if (!this.io) {
      return users;
    }
    const { adapter, sockets } = this.io.sockets;
    for (const [room, socketIds] of adapter.rooms) {
      if (room.startsWith(prefix)) {
        const userIds = [...socketIds].flatMap((id) => sockets.get(id)?.data.userId ?? []);
        users.set(room.slice(prefix.length), new Set(userIds));
      }
    }
    return users;
  }

  /** Like `usersByRoom`, with the guests. Each of their connections is one viewer. */
  viewersByRoom(prefix: string): Map<string, number> {
    const viewers = new Map([...this.usersByRoom(prefix)].map(([name, users]) => [name, users.size]));
    for (const [room, socketIds] of this.io?.of(GUESTS).adapter.rooms ?? []) {
      if (room.startsWith(prefix)) {
        const name = room.slice(prefix.length);
        viewers.set(name, (viewers.get(name) ?? 0) + socketIds.size);
      }
    }
    return viewers;
  }
}
