import { prometheus } from '@hono/prometheus';
import { Hono } from 'hono';
import { routePath } from 'hono/route';
import { collectDefaultMetrics, Gauge, Histogram, Registry } from 'prom-client';

import { type DomainEventName } from '@/shared/domain/events/domainEvents';

export type EventSource = 'other_instance' | 'this_instance';

/**
 * What Prometheus reads from this instance. The default buckets contain the limits that the platform is measured
 * against: 0.5 s for the API and 1 s for the chat.
 */
export class Metrics {
  private readonly registry = new Registry();

  private readonly eventDelivery = new Histogram({
    help: 'Time from publishing a domain event until this instance has handled it',
    labelNames: ['event', 'source'],
    name: 'domain_event_delivery_seconds',
    registers: [this.registry]
  });

  private readonly socketCommand = new Histogram({
    help: 'Time from receiving a Socket.IO command until it is handled',
    labelNames: ['event', 'code'],
    name: 'socket_command_duration_seconds',
    registers: [this.registry]
  });

  private readonly http = prometheus({
    metricOptions: {
      requestDuration: {
        // On Hono 5 the package itself writes `undefined`.
        customLabels: { route: (c) => routePath(c, -1) }
      },
      // The histogram counts the requests too.
      requestsTotal: { disabled: true }
    },
    registry: this.registry
  });

  /** Has to be the first one, so that it measures the others. For SSE it is the time until the stream opens. */
  readonly middleware = this.http.registerMetrics;

  collectProcess() {
    collectDefaultMetrics({ register: this.registry });
  }

  eventDelivered(event: DomainEventName, source: EventSource, milliseconds: number) {
    // The clocks of two instances can differ.
    this.eventDelivery.observe({ event, source }, Math.max(0, milliseconds) / 1000);
  }

  gauge(name: string, help: string, read: () => number) {
    new Gauge({
      collect() {
        this.set(read());
      },
      help,
      name,
      registers: [this.registry]
    });
  }

  routes() {
    return new Hono().get('/metrics', this.http.printMetrics);
  }

  socketCommandHandled(event: string, code: string, milliseconds: number) {
    this.socketCommand.observe({ code, event }, milliseconds / 1000);
  }
}
