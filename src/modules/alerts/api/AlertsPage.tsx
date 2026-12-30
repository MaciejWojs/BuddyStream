import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const {
  max_sound_seconds: MAX_SOUND_SECONDS,
  reconnect_ms: RECONNECT_MS,
  shown_seconds: SHOWN_SECONDS
} = APP_CONFIG.domain.limits.alerts;
const LEAVING_MS = 400;
// A few seconds more, for the file to load.
const MAX_SOUND_MS = (MAX_SOUND_SECONDS + 5) * 1000;

// The streamer can change all of it with the custom CSS of the source in OBS.
const styles = `
  body {
    margin: 0; background: transparent; font: 700 2.5rem/1.3 system-ui, sans-serif;
    /* Smaller in a small source, so that the longest alert fits also there. */
    font-size: clamp(1rem, 6vmin, 2.5rem);
  }
  main { display: grid; place-items: center; min-height: 100vh; box-sizing: border-box; padding: 1rem; }
  .alert {
    color: #fff; text-align: center; overflow-wrap: anywhere; animation: enter 400ms both;
    /* Readable on any picture: a dark edge around the letters and a soft shadow behind them. */
    text-shadow: 0 0 3px #000, 0 0 3px #000, 0 0 8px #000, 0 0 8px #000, 0 3px 12px #000, 0 0 32px #000;
  }
  .alert p { margin: 0; }
  .alert img { display: block; max-width: 100%; max-height: 50vh; margin: 0 auto 0.5rem; }
  .alert strong { color: #facc15; }
  .alert.leaving { animation: leave ${LEAVING_MS}ms both; }
  @keyframes enter { from { opacity: 0; translate: 0 1rem; } }
  @keyframes leave { to { opacity: 0; translate: 0 1rem; } }
`;

// The HTML comes from Alert, which escapes what the users have written.
const script = `
  const stage = document.querySelector('main');
  const waiting = [];
  let showing = false;
  let connected = false;
  let audioContext;

  // Ends the alert that is being shown.
  let skip = () => {};

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // The volume of the element itself ends at 100%. This way needs the CORS headers of the bucket.
  function setVolume(sound) {
    audioContext ??= new AudioContext();
    const gain = new GainNode(audioContext, { gain: sound.dataset.volume / 100 });
    audioContext.createMediaElementSource(sound).connect(gain).connect(audioContext.destination);
  }

  function playSound() {
    const sound = stage.querySelector('audio');
    if (!sound) return;
    // The preview in the studio is silent, or the streamer would hear every sound twice: there and from OBS.
    if (window === top) setVolume(sound);
    else sound.muted = true;
    const ended = new Promise((resolve) => {
      sound.addEventListener('ended', resolve);
      sound.addEventListener('error', resolve);
      // Refused in an ordinary browser until somebody clicks the page, but not in OBS.
      sound.play().catch(resolve);
    });
    return Promise.race([ended, wait(${MAX_SOUND_MS})]);
  }

  // An alert stays until its sound ends, so that sounds never overlap.
  async function showAll() {
    showing = true;
    while (waiting.length > 0) {
      stage.innerHTML = waiting.shift();
      const shown = Promise.all([wait(${SHOWN_SECONDS * 1000}), playSound()]);
      await Promise.race([shown, new Promise((resolve) => { skip = resolve; })]);
      stage.firstElementChild.classList.add('leaving');
      await wait(${LEAVING_MS});
      stage.innerHTML = '';
    }
    showing = false;
  }

  function connect() {
    const source = new EventSource(location.pathname + '/events');
    // OBS keeps the page open for hours. The connection was lost, perhaps to a deployment that has changed the page.
    source.addEventListener('open', () => {
      if (connected) location.reload();
      connected = true;
    });
    source.addEventListener('alert', ({ data }) => {
      waiting.push(JSON.parse(data).html);
      if (!showing) showAll();
    });
    source.addEventListener('alert_skipped', () => skip());
    // It reconnects by itself, but not after an error status, such as during a deployment.
    source.addEventListener('error', () => {
      if (source.readyState === EventSource.CLOSED) setTimeout(connect, ${RECONNECT_MS});
    });
  }

  connect();
`;

/** Opened by OBS as a browser source, over the picture of the stream. */
export function AlertsPage({ nonce }: { nonce?: string }) {
  return (
    <html lang="pl">
      <head>
        <meta charset="utf-8" />
        <title>Alerty</title>
        <style dangerouslySetInnerHTML={{ __html: styles }} />
      </head>
      <body>
        <main aria-live="polite" />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: script }} />
      </body>
    </html>
  );
}
