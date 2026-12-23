/** Vuelve a cargar los países sobre un esquema existente (idempotente). Uso: npm run db:seed */
import { seedCountries } from '../seeds/seed-countries.js';
import { withClient } from './with-client.js';

await withClient(async (client) => {
  await seedCountries(client);
  console.log('Países cargados.');
});
