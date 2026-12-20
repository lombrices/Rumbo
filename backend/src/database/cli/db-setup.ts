/**
 * Crea el esquema y carga los países.
 *   npm run db:setup            -> aplica migraciones y seed sobre una base vacía
 *   npm run db:setup -- --reset -> borra el esquema public antes (solo desarrollo)
 */
import { Client } from 'pg';
import { migrate } from '../migrate.js';
import { seedCountries } from '../seeds/seed-countries.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Falta DATABASE_URL');

const client = new Client({ connectionString });
await client.connect();
try {
  const files = await migrate(client, {
    reset: process.argv.includes('--reset'),
  });
  console.log(`Migraciones aplicadas: ${files.join(', ')}`);
  await seedCountries(client);
  console.log('Países cargados.');
} finally {
  await client.end();
}
