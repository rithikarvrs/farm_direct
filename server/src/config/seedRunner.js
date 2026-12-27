import { connectDatabase } from './database.js';
import { seedDatabaseIfEmpty } from './seed.js';

await connectDatabase();
const result = await seedDatabaseIfEmpty();
console.log(result);
process.exit(0);
