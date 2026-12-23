import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ClientBase } from 'pg';

const MIGRATIONS_DIR = join(import.meta.dirname, 'migrations');
const INITIAL_MIGRATION = '001_create_database_completo.sql';
const INITIAL_TABLES = [
  'continents',
  'regions',
  'countries',
  'capitals',
  'users',
  'auth_identities',
  'user_sessions',
  'country_mastery',
  'answers',
];
/** Identifica el bloqueo que impide dos migraciones a la vez; el valor es arbitrario. */
const MIGRATION_LOCK_ID = 7_862_601;

interface MigrateOptions {
  /** Borra antes el esquema public, con todos sus datos. */
  reset?: boolean;
  dir?: string;
}

/**
 * Aplica, en orden, los .sql de migrations/ que la base todavía no tiene y los
 * anota en schema_migrations. Todo va en una transacción: si algo falla, la
 * base queda como estaba. Por eso los .sql no llevan BEGIN ni COMMIT.
 * Devuelve los archivos aplicados.
 */
export async function migrate(
  client: ClientBase,
  { reset = false, dir = MIGRATIONS_DIR }: MigrateOptions = {},
): Promise<string[]> {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_LOCK_ID]);
    if (reset) {
      await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    }
    const applied = await readAppliedMigrations(client);
    const pending = files.filter((file) => !applied.has(file));
    for (const file of pending) {
      await client.query(readFileSync(join(dir, file), 'utf8'));
      await recordMigration(client, file);
    }
    await client.query('COMMIT');
    return pending;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function readAppliedMigrations(client: ClientBase): Promise<Set<string>> {
  if (!(await tableExists(client, 'schema_migrations'))) {
    await client.query(
      `CREATE TABLE schema_migrations (
         name        TEXT        PRIMARY KEY,
         applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    if (await tableExists(client, 'countries')) {
      await assertInitialSchema(client);
      await recordMigration(client, INITIAL_MIGRATION);
    }
  }
  const { rows } = await client.query<{ name: string }>(
    'SELECT name FROM schema_migrations',
  );
  return new Set(rows.map((row) => row.name));
}

/**
 * Una base creada antes de que existiera schema_migrations ya tiene la
 * migración inicial, pero pudo quedar en una versión anterior del archivo.
 */
async function assertInitialSchema(client: ClientBase): Promise<void> {
  for (const table of INITIAL_TABLES) {
    if (!(await tableExists(client, table))) {
      throw new Error(
        `Esta base es de una versión anterior de Rumbo: le falta la tabla "${table}". ` +
          'Si es tu base de desarrollo, recréala con `npm run db:setup -- --reset` (borra sus datos).',
      );
    }
  }
  const { rows } = await client.query<{ accepts_map: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conrelid = 'public.answers'::regclass AND contype = 'c'
         AND pg_get_constraintdef(oid) LIKE '%''map''%'
     ) AS accepts_map`,
  );
  if (!rows[0].accepts_map) {
    throw new Error(
      'Esta base es de antes del modo Mapa. Actualízala sin perder datos con el SQL ' +
        'de "Las respuestas del Mapa no se guardan" en el README y vuelve a intentarlo.',
    );
  }
}

async function tableExists(
  client: ClientBase,
  table: string,
): Promise<boolean> {
  const { rows } = await client.query<{ present: boolean }>(
    'SELECT to_regclass($1) IS NOT NULL AS present',
    [`public.${table}`],
  );
  return rows[0].present;
}

async function recordMigration(
  client: ClientBase,
  name: string,
): Promise<void> {
  await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [
    name,
  ]);
}
