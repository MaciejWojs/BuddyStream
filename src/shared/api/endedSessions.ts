import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const ACCESS_TOKEN_MS = APP_CONFIG.security.access_token_expires_in_minutes * 60_000;

/** Sessions that have ended before their access token has expired. Later the token is refused anyway. */
class EndedSessions {
  private readonly ids = new Set<string>();

  add(sessionId: string) {
    this.ids.add(sessionId);
    setTimeout(() => this.ids.delete(sessionId), ACCESS_TOKEN_MS).unref();
  }

  has(sessionId: string) {
    return this.ids.has(sessionId);
  }
}

export const endedSessions = new EndedSessions();
