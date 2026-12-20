/** Vuelve a cargar los países sobre un esquema existente (idempotente). Uso: npm run db:seed */
import { Client } from 'pg';
import { seedCountries } from '../seeds/seed-countries.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Falta DATABASE_URL');

const client = new Client({ connectionString });
await client.connect();
try {
  await seedCountries(client);
  console.log('Países cargados.');
} finally {
  await client.end();
}
