export type JwtPayload = {
  /** Seconds since the epoch. */
  exp: number;
  sub: string;
};

export type ENV = {
  Variables: {
    'jwt-payload': JwtPayload | undefined;
  };
};
