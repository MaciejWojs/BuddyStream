import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const RECONNECT_MS = APP_CONFIG.domain.limits.alerts.reconnect_ms;

/** Part of the script of an overlay: `connect` listens to the events of the page, with a function for each of them. */
export const connectScript = `
  let connected = false;

  function connect(handlers) {
    const source = new EventSource(location.pathname + '/events' + location.search);
    // OBS keeps the page open for hours. The connection was lost, perhaps to a deployment that has changed the page.
    source.addEventListener('open', () => {
      if (connected) location.reload();
      connected = true;
    });
    for (const [type, handle] of Object.entries(handlers)) {
      source.addEventListener(type, ({ data }) => handle(JSON.parse(data)));
    }
    // It reconnects by itself, but not after an error status, such as during a deployment.
    source.addEventListener('error', () => {
      if (source.readyState === EventSource.CLOSED) setTimeout(() => connect(handlers), ${RECONNECT_MS});
    });
  }
`;
