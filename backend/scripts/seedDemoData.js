import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDemoDataRecords } from '../services/demoSeedService.js';

const seedDemoData = async () => {
  if (env.nodeEnv === 'production') {
    throw new Error(
      'Demo seed script is strictly disabled in production environments.'
    );
  }

  await connectDatabase();
  await seedDemoDataRecords();

  console.log(
    '[LAAVIYA] [DEMO DATA] Seeded categories (3), sample products (3), and coupon (LAAVIYA10).'
  );
};

seedDemoData()
  .catch((error) => {
    console.error('[LAAVIYA] Demo seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
