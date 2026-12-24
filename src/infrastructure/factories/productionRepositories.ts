import { IvsClient } from '@aws-sdk/client-ivs';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type HashStore } from '@/infrastructure/key-value/HashStore';
import { type ChatBlockCache } from '@/modules/chat/infrastructure/repository/CachedChatBlock.repository';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';
import { LiveVideoIvs } from '@/shared/video/LiveVideoIvs';
import { RecordingsS3 } from '@/shared/video/RecordingsS3';
import { StreamKeyCipher } from '@/shared/video/StreamKeyCipher';

import { DbDaoFactory } from './DbDaoFactory';
import { RepositoryFactory } from './RepositoryFactory';

const IVS_TIMEOUT_MS = 3_000;

export function productionRepositories(cache?: ChatBlockCache & HashStore) {
  return new RepositoryFactory(new DbDaoFactory(), createMediaStorageS3(s3Config()), cache, broadcasting());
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
    requestHandler: { requestTimeout: IVS_TIMEOUT_MS, throwOnRequestTimeout: true }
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
      return { accessKeyId, bucket, region, secretAccessKey, sessionToken };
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
