import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import type { CountryDto } from '../src/countries/country.types.js';
import { migrate } from '../src/database/migrate.js';
import { seedCountries } from '../src/database/seeds/seed-countries.js';

// Usa una base desechable: el test borra y recrea su esquema.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('GET /countries (e2e, PostgreSQL)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      await migrate(client, { reset: true });
      await seedCountries(client);
      // El seed es idempotente: una segunda carga no duplica nada.
      await seedCountries(client);
    } finally {
      await client.end();
    }

    process.env.DATABASE_URL = databaseUrl;
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('devuelve los 197 países ordenados por continente', async () => {
    const res = await request(app.getHttpServer())
      .get('/countries')
      .expect(200);
    const countries = res.body as CountryDto[];

    expect(countries).toHaveLength(197);
    const continentOrder = [...new Set(countries.map((c) => c.continent.code))];
    expect(continentOrder).toEqual([
      'europa',
      'america',
      'asia',
      'africa',
      'oceania',
    ]);
  });

  it('incluye capitales, variantes, bandera y forma del mapa', async () => {
    const res = await request(app.getHttpServer())
      .get('/countries')
      .expect(200);
    const countries = res.body as CountryDto[];
    const bolivia = countries.find((c) => c.isoAlpha3 === 'BOL')!;
    const ukraine = countries.find((c) => c.isoAlpha3 === 'UKR')!;

    expect(bolivia).toMatchObject({
      name: 'Bolivia',
      flagCode: 'bo',
      region: { code: 'sudamerica', name: 'Sudamérica' },
      mapShapeId: '068',
    });
    expect(bolivia.capitals.map((c) => [c.name, c.isPrimary])).toEqual([
      ['Sucre', true],
      ['La Paz', false],
    ]);
    expect(ukraine.capitals[0].acceptedVariants).toContain('Kyiv');
    expect(typeof ukraine.latitude).toBe('number');
  });
});
