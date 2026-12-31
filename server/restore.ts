import path from 'node:path';
import { restoreBackup } from './backup.ts';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run restore -- path/to/aura-....aurabk');
  process.exit(1);
}
try {
  const aside = await restoreBackup(path.resolve(file), path.resolve('data'));
  console.log(`Restored. The previous data was kept in ${aside}. Start the server again.`);
} catch (err) {
  console.error(`Nothing was restored: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
}
