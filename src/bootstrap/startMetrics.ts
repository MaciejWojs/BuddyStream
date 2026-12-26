import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type Metrics } from '@/infrastructure/metrics/Metrics';

/** On a port of its own, because everything on the main one is public. */
export function startMetrics(metrics: Metrics, connections: () => { chat: number; sse: number }) {
  const port = EnvProvider.getInstance().get('METRICS_PORT');
  if (!port) {
    return undefined;
  }
  metrics.collectProcess();
  metrics.gauge('chat_connections', 'Open Socket.IO connections', () => connections().chat);
  metrics.gauge('sse_connections', 'Open SSE connections', () => connections().sse);
  return Bun.serve({ fetch: metrics.routes().fetch, port });
}
