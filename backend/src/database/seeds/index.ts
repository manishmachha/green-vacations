import { env } from '../../config/env';
import { logger } from '../../core/utils/logger';
import { applyAdminReset, seedRolesAndPermissions, seedSuperAdmin } from './reference.seed';
import { seedStarterContent } from './content.seed';
import { seedExpansion } from './expansion.seed';
import { seedStories } from './stories.seed';

/** Runs on every start; each step is idempotent. */
export async function runSeeds(): Promise<void> {
  await seedRolesAndPermissions();
  await seedSuperAdmin();
  await applyAdminReset();
  if (env.seedSampleData) {
    await seedStarterContent();
    await seedExpansion();
    await seedStories();
  } else {
    logger.info('Starter content seeding is disabled (SEED_SAMPLE_DATA=false)');
  }
}
