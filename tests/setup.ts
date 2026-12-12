import '@hono/zod-openapi';

import { afterEach, beforeEach, mock } from 'bun:test';

import { beginAppTest, endAppTest } from './appTestContext';

beforeEach(() => {
  beginAppTest();
});

afterEach(() => {
  endAppTest();
  mock.restore();
});
