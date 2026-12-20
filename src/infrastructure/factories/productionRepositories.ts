import { IvsClient } from '@aws-sdk/client-ivs';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type ChatBlockCache } from '@/modules/chat/infrastructure/repository/CachedChatBlock.repository';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';
import { LiveVideoIvs } from '@/shared/video/LiveVideoIvs';
import { StreamKeyCipher } from '@/shared/video/StreamKeyCipher';

import { DbDaoFactory } from './DbDaoFactory';
import { RepositoryFactory } from './RepositoryFactory';

export function productionRepositories(cache?: ChatBlockCache) {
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
  return { keys: new StreamKeyCipher(secret), video: new LiveVideoIvs(new IvsClient({ region })) };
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
