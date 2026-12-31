import { type Language } from '../language';

export type JwtPayload = {
  /** Seconds since the epoch. */
  exp: number;
  /** The session, which is the id of the refresh token. */
  sid: string;
  sub: string;
};

export type ENV = {
  Variables: {
    'jwt-payload': JwtPayload | undefined;
    language: Language;
  };
};
