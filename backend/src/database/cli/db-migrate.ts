/** Aplica solo las migraciones pendientes, sin tocar los datos. Uso: npm run db:migrate */
import { migrate } from '../migrate.js';
import { logMigrations, withClient } from './with-client.js';

await withClient(async (client) => {
  logMigrations(await migrate(client));
});
