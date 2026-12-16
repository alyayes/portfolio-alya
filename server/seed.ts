/**
 * Database seeder.
 *
 *   npm run seed            create the tables and fill whatever is still empty (safe, keeps CMS edits)
 *   npm run seed -- --fresh reset all content to src/data/portfolio.ts (keeps contact form messages)
 *
 * Uses the same DB_* settings as the server (.env locally, environment variables on hosting).
 */
import 'dotenv/config';
import { createSchema, DB_NAME, pool, seedDatabase } from './db';

const fresh = process.argv.includes('--fresh');

async function main() {
  console.log(`[seed] Database "${DB_NAME}" · mode: ${fresh ? 'fresh (reset content)' : 'fill missing only'}`);
  await createSchema();
  const result = await seedDatabase({ fresh });
  console.log(
    `[seed] Done. Rows written: sections ${result.sections}, projects ${result.projects}, experiences ${result.experiences}.`,
  );
  if (!fresh && result.sections + result.projects + result.experiences === 0) {
    console.log('[seed] Nothing was missing. Run "npm run seed -- --fresh" to reset everything to the defaults.');
  }
}

main()
  .catch((err) => {
    console.error('[seed] Failed:', err?.message ?? err);
    process.exitCode = 1;
  })
  .finally(() => pool?.end());
