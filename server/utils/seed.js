import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function run() {
  await connectDatabase();
  const res = await seedDatabase({ force: true });
  console.log('[SEED]', res.message);
  await disconnectDatabase();
}

run().catch((err) => {
  console.error('[SEED ERROR]', err);
  process.exit(1);
});
