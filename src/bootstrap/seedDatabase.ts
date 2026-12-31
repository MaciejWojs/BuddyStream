import { EnvProvider } from '@/config/runtime/EnvProvider';
import { db } from '@/infrastructure/db/client';
import { productionRepositories } from '@/infrastructure/factories/productionRepositories';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';

import { SampleSeed } from './SampleSeed';

/** Adds the roles and permissions that are missing, and the sample data if they have a password. Safe to run again. */
export async function seedDatabase() {
  const repositories = productionRepositories();
  await new AuthorizationSeed(repositories).execute();
  const samplePassword = EnvProvider.getInstance().get('SEED_SAMPLE_PASSWORD');
  if (samplePassword) {
    const added = await new SampleSeed(repositories).execute(samplePassword);
    console.log(added ? 'Sample data added' : 'Sample data already exist');
  }
  await db.$client.close();
  console.log('Seed finished');
}
