import exec from 'k6/execution';
import http from 'k6/http';

import { climb, report } from './levels.ts';

type Data = { password: string; streams: { ownerId: string; streamId: string }[]; viewers: Viewer[] };
type Viewer = { accessToken: string; email: string };

const BASE_URL = `${__ENV.BASE_URL ?? 'http://localhost:3000'}/api/v1`;
/** Requests per second. */
const LEVELS = (__ENV.LEVELS ?? '50,100,200,400').split(',').map(Number);
const KIND = __ENV.KIND ?? 'read';

const data: Data = JSON.parse(open('./data.json'));
const { level, stages, summaryTrendStats, thresholds } = climb(LEVELS);

const kinds: Record<string, (index: number) => void> = {
  /** Slow on purpose: the password goes through argon2id. */
  login(index) {
    const { email } = pick(data.viewers, index);
    http.post(`${BASE_URL}/auth/login`, JSON.stringify({ email, password: data.password }), {
      headers: { 'Content-Type': 'application/json' },
      tags: { level: level() }
    });
  },
  read(index) {
    const { streamId } = pick(data.streams, index);
    http.get(`${BASE_URL}/streams/${streamId}`, { tags: { level: level(), name: 'GET /streams/:streamId' } });
  },
  /** Every viewer follows in one iteration and stops in the same one, so the test can go on for any time. */
  write(index) {
    const { accessToken } = pick(data.viewers, index);
    const url = `${BASE_URL}/users/${pick(data.streams, index).ownerId}/follow`;
    const params = {
      headers: { Cookie: `accessToken=${accessToken}` },
      tags: { level: level(), name: '/users/:userId/follow' }
    };
    http.post(url, null, params);
    http.del(url, null, params);
  }
};

const request = kinds[KIND];
if (!request) {
  throw new Error(`KIND is one of ${Object.keys(kinds).join(', ')}`);
}

export const options = {
  scenarios: {
    api: { executor: 'ramping-arrival-rate', maxVUs: 1000, preAllocatedVUs: 100, stages, startRate: 1, timeUnit: '1s' }
  },
  summaryTrendStats,
  thresholds: thresholds({
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    http_reqs: ['count>=0']
  })
};

export default function () {
  request!(exec.scenario.iterationInTest);
}

export function handleSummary(summary: Parameters<typeof report>[1]) {
  return report(`api-${KIND}`, summary);
}

function pick<T>(items: T[], index: number) {
  return items[index % items.length]!;
}
