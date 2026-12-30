import { GenericContainer, type StartedTestContainer } from 'testcontainers';

import { containerName } from '../containerName';

let container: StartedTestContainer;

/** The S3 of Floci, the same as in the local cluster. It does not check credentials. */
export async function startS3() {
  container = await new GenericContainer('floci/floci:2.6.0')
    .withName(containerName('s3'))
    .withExposedPorts(4566)
    .start();
  const created = await request('', { method: 'PUT' });
  if (!created.ok) {
    throw new Error(await created.text());
  }
}

export async function stopS3() {
  await container?.stop();
}

export function options() {
  return {
    accessKeyId: 'test',
    bucket: 'test',
    endpoint: `http://${container.getHost()}:${container.getMappedPort(4566)}`,
    // The default one of S3, so that a bucket can be created without naming it.
    region: 'us-east-1',
    secretAccessKey: 'test'
  };
}

/** As a browser does it. */
export function request(key: string, init?: RequestInit) {
  const { bucket, endpoint } = options();
  return fetch(`${endpoint}/${bucket}/${key}`, init);
}
