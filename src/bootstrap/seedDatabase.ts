import { EnvProvider } from '@/config/runtime/EnvProvider';
import { db } from '@/infrastructure/db/client';
import { productionRepositories } from '@/infrastructure/factories/productionRepositories';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';

/** Adds the starting data that is missing, for now the roles and permissions. Safe to run again. */
export async function seedDatabase() {
  if (!EnvProvider.getInstance().get('SEED_ENABLED')) {
    console.log('Seed is disabled');
    return;
  }
  await new AuthorizationSeed(productionRepositories()).execute();
  await db.$client.close();
  console.log('Seed finished');
}
