import { IvsClient } from '@aws-sdk/client-ivs';
import { SQSClient } from '@aws-sdk/client-sqs';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type HashStore } from '@/infrastructure/key-value/HashStore';
import { type ExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { SqsQueue } from '@/infrastructure/queue/SqsQueue';
import { type ChatBlockCache } from '@/modules/chat/infrastructure/repository/CachedChatBlock.repository';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';
import { LiveVideoIvs } from '@/shared/video/LiveVideoIvs';
import { RecordingsS3 } from '@/shared/video/RecordingsS3';
import { StreamKeyCipher } from '@/shared/video/StreamKeyCipher';

import { DbDaoFactory } from './DbDaoFactory';
import { RepositoryFactory } from './RepositoryFactory';

export function productionRepositories(cache?: ChatBlockCache & ExpiringStore & HashStore) {
  const { jobs } = imageQueues();
  return new RepositoryFactory(
    new DbDaoFactory(),
    createMediaStorageS3(s3Config()),
    { send: (job) => jobs.send(JSON.stringify(job)) },
    cache,
    broadcasting()
  );
}

/** With the same account as the bucket. The address of a queue says also where its SQS is. */
export function imageQueues() {
  const env = EnvProvider.getInstance();
  const { accessKeyId, region, secretAccessKey, sessionToken } = s3Config();
  const client = new SQSClient({
    credentials: { accessKeyId, secretAccessKey, sessionToken },
    endpoint: new URL(env.get('IMAGE_JOBS_QUEUE_URL')).origin,
    region
  });
  return {
    jobs: new SqsQueue(client, env.get('IMAGE_JOBS_QUEUE_URL')),
    results: new SqsQueue(client, env.get('IMAGE_RESULTS_QUEUE_URL'))
  };
}

function broadcasting() {
  const env = EnvProvider.getInstance();
  const region = env.get('IVS_REGION');
  const secret = env.get('STREAM_KEY_SECRET');
  if (!region || !secret) {
    return undefined;
  }
  // The credentials come from the standard AWS variables or profile.
  const client = new IvsClient({
    region,
    // Without the second option a late answer is only logged.
    requestHandler: { requestTimeout: APP_CONFIG.system.ivs_timeout_ms, throwOnRequestTimeout: true }
  });
  return {
    keys: new StreamKeyCipher(secret),
    recordings: recordings(client, region),
    video: new LiveVideoIvs(client, env.get('IVS_RECORDING_CONFIGURATION_ARN'))
  };
}

function recordings(client: IvsClient, region: string) {
  const env = EnvProvider.getInstance();
  const bucket = env.get('RECORDINGS_BUCKET');
  const url = env.get('RECORDINGS_URL');
  if (!bucket || !url) {
    return undefined;
  }
  return new RecordingsS3({
    // The same credentials as for IVS. The ones for the images may belong to a local S3.
    options: async () => {
      const { accessKeyId, secretAccessKey, sessionToken } = await client.config.credentials();
      // Otherwise Bun takes `S3_ENDPOINT`, which may be a local S3 for the images.
      const endpoint = `https://s3.${region}.amazonaws.com`;
      return { accessKeyId, bucket, endpoint, region, secretAccessKey, sessionToken };
    },
    retentionDays: env.get('RECORDINGS_RETENTION_DAYS'),
    url: url.replace(/\/$/, '')
  });
}

function s3Config() {
  const env = EnvProvider.getInstance();
  return {
    accessKeyId: env.get('S3_ACCESS_KEY_ID'),
    bucket: env.get('S3_BUCKET'),
    endpoint: env.get('S3_ENDPOINT'),
    region: env.get('S3_REGION'),
    secretAccessKey: env.get('S3_SECRET_ACCESS_KEY'),
    sessionToken: env.get('S3_SESSION_TOKEN')
  };
}
