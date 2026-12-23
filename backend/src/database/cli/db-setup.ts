/**
 * Aplica las migraciones pendientes y carga los países. Conserva los datos.
 *   npm run db:setup            -> base nueva o existente
 *   npm run db:setup -- --reset -> borra todo antes (solo en una base local)
 */
import { migrate } from '../migrate.js';
import { seedCountries } from '../seeds/seed-countries.js';
import { logMigrations, readResetFlag, withClient } from './with-client.js';

const reset = readResetFlag();
await withClient(async (client) => {
  logMigrations(await migrate(client, { reset }));
  await seedCountries(client);
  console.log('Países cargados.');
});
