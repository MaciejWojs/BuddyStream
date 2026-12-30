import { afterAll, beforeAll } from 'bun:test';

import { startPostgres, stopPostgres } from './database/postgres';
import { startValkey, stopValkey } from './key-value/valkey';
import { startS3, stopS3 } from './storage/s3';

const START_TIMEOUT_MS = 120_000;

// Once for all the files, so they must not leave anything that another one could see.
beforeAll(async () => {
  await Promise.all([startPostgres(), startValkey(), startS3()]);
}, START_TIMEOUT_MS);

afterAll(async () => {
  await Promise.all([stopPostgres(), stopValkey(), stopS3()]);
});
