import exec from 'k6/execution';
import http from 'k6/http';
import { Counter, Rate, Trend } from 'k6/metrics';

import { climb, report } from './levels.ts';
import { connect } from './socketio.ts';

type Data = { streams: { streamId: string }[]; viewers: { accessToken: string }[] };
type Message = { body: string };
type Ack = { code?: string };

const BASE_URL = __ENV.BASE_URL ?? 'http://localhost:3000';
const LEVELS = (__ENV.LEVELS ?? '100,200,300').split(',').map(Number);
const VIEWERS_PER_STREAM = 10;
const CHAT_EVERY_MS = 10_000;
const API_EVERY_MS = 10_000;
const RECONNECT_MS = 1_000;

const data: Data = JSON.parse(open('./data.json'));
const { level, now, stages, summaryTrendStats, thresholds } = climb(LEVELS);

const chatAck = new Trend('chat_ack', true);
const chatDelivery = new Trend('chat_delivery', true);
/** From the lost connection to being back in the chat room. */
const chatOutage = new Trend('chat_outage', true);
const chatRefused = new Rate('chat_refused');
const chatSent = new Counter('chat_sent');
const chatReceived = new Counter('chat_received');

export const options = {
  scenarios: {
    viewers: { executor: 'ramping-vus', gracefulStop: '0s', stages, startVUs: 0 }
  },
  summaryTrendStats,
  thresholds: thresholds({
    chat_ack: ['p(95)<1000'],
    chat_delivery: ['p(95)<1000'],
    chat_outage: ['max>=0'],
    chat_received: ['count>=0'],
    chat_refused: ['rate<0.01'],
    chat_sent: ['count>=0'],
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01']
  })
};

/** A viewer with the stream page open: reads the API, holds the chat and writes to it. One iteration is one viewer. */
export default function () {
  const index = exec.scenario.iterationInTest;
  const { streamId } = pick(data.streams, Math.floor(index / VIEWERS_PER_STREAM));
  const cookie = cookieOf(index);
  let lostAt: number | null = null;
  let joined = false;
  let send = () => {};

  const openChat = () => {
    const chat = connect(BASE_URL, cookie, {
      onClose() {
        lostAt ??= now();
        joined = false;
        setTimeout(openChat, RECONNECT_MS);
      },
      onConnect() {
        chat.emit<Ack>('chat:join', { streamId }, ({ code }) => {
          joined = !code;
          chatRefused.add(Boolean(code), { level: level() });
          if (joined && lostAt !== null) {
            chatOutage.add(now() - lostAt, { level: level() });
            lostAt = null;
          }
        });
      },
      onEvent(name, message: Message) {
        if (name === 'chat.message.sent') {
          const [sentAt, sentLevel = 'ramp'] = message.body.split(' ');
          chatDelivery.add(now() - Number(sentAt), { level: sentLevel });
          chatReceived.add(1, { level: sentLevel });
        }
      }
    });
    send = () => {
      const sentAt = now();
      const sentLevel = level();
      chat.emit<Ack>('chat:send', { body: `${sentAt} ${sentLevel} load`, streamId }, ({ code }) => {
        chatRefused.add(Boolean(code), { level: sentLevel });
        if (!code) {
          chatAck.add(now() - sentAt, { level: sentLevel });
          chatSent.add(1, { level: sentLevel });
        }
      });
    };
  };

  const readApi = () => {
    // The asynchronous request does not hold up the chat of this viewer.
    const params = { headers: { Cookie: cookie }, tags: { level: level() } };
    void http.asyncRequest('GET', `${BASE_URL}/api/v1/auth/me`, null, params);
    void http.asyncRequest('GET', `${BASE_URL}/api/v1/streams/${streamId}`, null, {
      ...params,
      tags: { ...params.tags, name: 'GET /streams/:streamId' }
    });
  };

  readApi();
  openChat();
  // Spread out, so that the viewers do not act all at once.
  setTimeout(() => setInterval(() => joined && send(), CHAT_EVERY_MS), Math.random() * CHAT_EVERY_MS);
  setTimeout(() => setInterval(readApi, API_EVERY_MS), Math.random() * API_EVERY_MS);
}

export function handleSummary(summary: Parameters<typeof report>[1]) {
  return report('viewers', summary);
}

function cookieOf(index: number) {
  return `accessToken=${pick(data.viewers, index).accessToken}`;
}

function pick<T>(items: T[], index: number) {
  return items[index % items.length]!;
}
