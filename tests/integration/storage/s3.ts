import { afterAll, beforeAll } from 'bun:test';

import { GenericContainer, type StartedTestContainer } from 'testcontainers';

const START_TIMEOUT_MS = 120_000;

/** Starts the S3 of Floci, the same as in the local cluster, for the tests of a file. It does not check credentials. */
export function startS3() {
  let container: StartedTestContainer;

  const options = () => ({
    accessKeyId: 'test',
    bucket: 'test',
    endpoint: `http://${container.getHost()}:${container.getMappedPort(4566)}`,
    // The default one of S3, so that a bucket can be created without naming it.
    region: 'us-east-1',
    secretAccessKey: 'test'
  });
  /** As a browser does it. */
  const request = (key: string, init?: RequestInit) => {
    const { bucket, endpoint } = options();
    return fetch(`${endpoint}/${bucket}/${key}`, init);
  };

  beforeAll(async () => {
    container = await new GenericContainer('floci/floci:2.6.0').withExposedPorts(4566).start();
    const created = await request('', { method: 'PUT' });
    if (!created.ok) {
      throw new Error(await created.text());
    }
  }, START_TIMEOUT_MS);

  afterAll(async () => {
    await container?.stop();
  });

  return { options, request };
}
