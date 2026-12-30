import { type DomainEvents } from '@/infrastructure/events/DomainEvents';

import { type PlayNextAlert } from '../application/PlayNextAlert';

/** Longer than the page needs to hide an alert. The key in Valkey has to expire before. */
const PAUSE_MS = 500;

/**
 * Plays the next alert when the current one ends. Every instance tries, so that the queue goes on when one of them
 * stops, and the queue lets only the first of them do it.
 */
export function playAlerts(events: DomainEvents, playNextAlert: Pick<PlayNextAlert, 'execute'>) {
  events.onEveryInstance('alert.raised', ({ alert, streamerId }) => {
    const playNext = async () => {
      const playing = await playNextAlert.execute(streamerId);
      // The clock of Valkey was set back, so the key is still there.
      if (playing?.id === alert.id) {
        playNextIn(PAUSE_MS);
      }
    };
    const playNextIn = (ms: number) => {
      const timer = setTimeout(() => {
        playNext().catch((error: unknown) => {
          console.error('Next alert failed', error);
        });
      }, ms);
      timer.unref();
    };
    playNextIn(alert.seconds * 1000 + PAUSE_MS);
  });
}
