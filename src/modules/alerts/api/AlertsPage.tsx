import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const { reconnect_ms: RECONNECT_MS, shown_ms: SHOWN_MS } = APP_CONFIG.domain.limits.alerts;

// The streamer can change all of it with the custom CSS of the source in OBS.
const styles = `
  body { margin: 0; background: transparent; font: 700 2.5rem/1.3 system-ui, sans-serif; }
  main { display: grid; place-items: center; min-height: 100vh; box-sizing: border-box; padding: 1rem; }
  .alert {
    color: #fff; text-align: center; overflow-wrap: anywhere; animation: alert ${SHOWN_MS}ms both;
    /* Readable on any picture: a dark edge around the letters and a soft shadow behind them. */
    text-shadow: 0 0 3px #000, 0 0 3px #000, 0 0 8px #000, 0 0 8px #000, 0 3px 12px #000, 0 0 32px #000;
  }
  .alert p { margin: 0; }
  .alert img { display: block; max-width: 100%; max-height: 50vh; margin: 0 auto 0.5rem; }
  .alert strong { color: #facc15; }
  @keyframes alert {
    0%, 100% { opacity: 0; translate: 0 1rem; }
    7%, 93% { opacity: 1; translate: none; }
  }
`;

// The HTML comes from Alert, which escapes what the users have written.
const script = `
  const stage = document.querySelector('main');
  const waiting = [];
  let showing = false;
  let connected = false;

  function showNext() {
    const alert = waiting.shift();
    showing = alert !== undefined;
    stage.innerHTML = alert ?? '';
    if (showing) setTimeout(showNext, ${SHOWN_MS});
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
      if (!showing) showNext();
    });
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
