import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ClientBase } from 'pg';

const MIGRATIONS_DIR = join(import.meta.dirname, 'migrations');

/** Aplica los archivos .sql de migrations/ en orden. Con `reset`, borra antes el esquema public. */
export async function migrate(
  client: ClientBase,
  { reset = false }: { reset?: boolean } = {},
): Promise<string[]> {
  if (reset) {
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  }
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    await client.query(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
  }
  return files;
}
