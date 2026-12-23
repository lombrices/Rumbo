import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from 'pg';
import { migrate } from '../src/database/migrate.js';

// Usa una base desechable: el test borra y recrea su esquema.
const databaseUrl = process.env.TEST_DATABASE_URL;
const INITIAL = '001_create_database_completo.sql';

describe.skipIf(!databaseUrl)('Migraciones (e2e, PostgreSQL)', () => {
  let client: Client;
  let dir: string;

  beforeAll(async () => {
    client = new Client({ connectionString: databaseUrl });
    await client.connect();
  });

  beforeEach(async () => {
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    dir = mkdtempSync(join(tmpdir(), 'rumbo-migrations-'));
    copyFileSync(
      join(import.meta.dirname, '../src/database/migrations', INITIAL),
      join(dir, INITIAL),
    );
  });

  afterEach(() => rmSync(dir, { recursive: true }));
  afterAll(() => client?.end());

  const addMigration = (name: string, sql: string) =>
    writeFileSync(join(dir, name), sql);
  const addUser = () =>
    client.query(
      `INSERT INTO users (email, display_name) VALUES ('jugadora@example.com', 'Jugadora')`,
    );
  const countUsers = async () =>
    (await client.query('SELECT * FROM users')).rowCount;

  it('crea la base vacía y no repite lo ya aplicado', async () => {
    expect(await migrate(client, { dir })).toEqual([INITIAL]);
    expect(await migrate(client, { dir })).toEqual([]);
  });

  it('aplica solo la migración nueva y conserva los datos', async () => {
    await migrate(client, { dir });
    await addUser();
    addMigration('002_prueba.sql', 'ALTER TABLE users ADD COLUMN prueba TEXT;');

    expect(await migrate(client, { dir })).toEqual(['002_prueba.sql']);
    expect(await countUsers()).toBe(1);
  });

  it('reconoce una base anterior al registro de migraciones, con sus datos', async () => {
    await migrate(client, { dir });
    await addUser();
    // Como la base local de la etapa 3: sin registro y con restos de esa rama.
    await client.query(`
      DROP TABLE schema_migrations;
      CREATE TABLE lesson_completions (id INT);
      ALTER TABLE answers DROP CONSTRAINT answers_question_type_check,
        ADD CONSTRAINT answers_question_type_check CHECK (question_type IN
          ('country-to-capital', 'capital-to-country', 'map', 'write-capital'));
    `);

    expect(await migrate(client, { dir })).toEqual([]);
    expect(await countUsers()).toBe(1);
    addMigration('002_prueba.sql', 'ALTER TABLE users ADD COLUMN prueba TEXT;');
    expect(await migrate(client, { dir })).toEqual(['002_prueba.sql']);
  });

  it('si una migración falla, deja la base como estaba', async () => {
    await migrate(client, { dir });
    await addUser();
    addMigration('002_prueba.sql', 'ALTER TABLE users ADD COLUMN prueba TEXT;');
    addMigration('003_rota.sql', 'ALTER TABLE no_existe ADD COLUMN x INT;');

    await expect(migrate(client, { dir })).rejects.toThrow(/no_existe/);
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    expect(rows).toEqual([{ name: INITIAL }]);
    expect(
      (await client.query('SELECT * FROM users')).rows[0],
    ).not.toHaveProperty('prueba');
  });

  it('no da por buena una base de antes del modo Mapa o de las cuentas', async () => {
    await migrate(client, { dir });
    await client.query(`
      DROP TABLE schema_migrations;
      ALTER TABLE answers DROP CONSTRAINT answers_question_type_check,
        ADD CONSTRAINT answers_question_type_check
        CHECK (question_type IN ('country-to-capital', 'capital-to-country'));
    `);
    await expect(migrate(client, { dir })).rejects.toThrow(/modo Mapa/);

    await client.query('DROP TABLE users CASCADE');
    await expect(migrate(client, { dir })).rejects.toThrow(/"users"/);
  });
});
