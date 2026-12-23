import {
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { attachDatabasePool } from '@vercel/functions/db-connections';
import { Pool } from 'pg';
import { PG_POOL } from './database.constants.js';

function createPool(connectionString: string): Pool {
  const pool = new Pool({
    connectionString,
    // Por defecto pg espera sin límite; así una base inaccesible da un error claro.
    connectionTimeoutMillis: 10_000,
  });
  // Sin este listener, que la base cierre una conexión inactiva (Neon lo hace
  // al suspenderse) tumbaría el proceso. El pool abre otra cuando la necesita.
  pool.on('error', (error) => {
    new Logger('PostgreSQL').warn(
      `Conexión inactiva cerrada: ${error.message}`,
    );
  });
  // En Vercel, cierra las conexiones inactivas antes de suspender la función.
  attachDatabasePool(pool);
  return pool;
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createPool(config.getOrThrow<string>('DATABASE_URL')),
    },
  ],
  exports: [PG_POOL],
})
export class DatabaseModule implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseModule.name);

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /** Falla al arrancar, con una pista clara, si PostgreSQL no responde o falta el esquema. */
  async onModuleInit(): Promise<void> {
    let schemaReady: boolean;
    try {
      const { rows } = await this.pool.query<{ ready: boolean }>(
        `SELECT to_regclass('public.countries') IS NOT NULL AS ready`,
      );
      schemaReady = rows[0].ready;
    } catch (error) {
      throw new Error(
        'No se pudo conectar a PostgreSQL con DATABASE_URL. ¿Está corriendo la base (docker compose up -d)? ' +
          `Detalle: ${(error as Error).message}`,
        { cause: error },
      );
    }
    if (!schemaReady) {
      throw new Error(
        'La base de datos no tiene el esquema de Rumbo. Ejecuta `npm run db:setup` en backend/.',
      );
    }
    this.logger.log('PostgreSQL conectado');
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
