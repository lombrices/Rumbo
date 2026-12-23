import { Client } from 'pg';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL');
  return url;
}

/** Abre una conexión con DATABASE_URL para un comando y la cierra al terminar. */
export async function withClient(
  run: (client: Client) => Promise<void>,
): Promise<void> {
  const client = new Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

/** Lee --reset y lo rechaza fuera del computador local: borraría datos reales. */
export function readResetFlag(): boolean {
  const reset = process.argv.includes('--reset');
  if (reset && !LOCAL_HOSTS.includes(new URL(databaseUrl()).hostname)) {
    throw new Error(
      '--reset borra todos los datos y solo se permite en una base local.',
    );
  }
  return reset;
}

export function logMigrations(files: string[]): void {
  console.log(
    files.length > 0
      ? `Migraciones aplicadas: ${files.join(', ')}`
      : 'La base ya está al día: no había migraciones pendientes.',
  );
}
