import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import type { ContinentDto } from '../src/countries/country.types.js';
import { migrate } from '../src/database/migrate.js';
import { seedCountries } from '../src/database/seeds/seed-countries.js';
import type {
  ChoiceQuestionDto,
  LessonDto,
  PathDto,
} from '../src/lessons/lesson.types.js';

// Usa una base desechable: el test borra y recrea su esquema.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('Lecciones (e2e, PostgreSQL)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      await migrate(client, { reset: true });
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

  it('GET /continents devuelve los 5 continentes con sus países', async () => {
    const res = await request(app.getHttpServer())
      .get('/continents')
      .expect(200);
    const continents = res.body as ContinentDto[];

    expect(continents.map((c) => c.code)).toEqual([
      'europa',
      'america',
      'asia',
      'africa',
      'oceania',
    ]);
    expect(continents.reduce((sum, c) => sum + c.countryCount, 0)).toBe(197);
  });

  it('GET /lessons/quiz arma 10 preguntas del continente pedido', async () => {
    const [countriesRes, quizRes] = await Promise.all([
      request(app.getHttpServer()).get('/countries').expect(200),
      request(app.getHttpServer())
        .get('/lessons/quiz?continent=oceania')
        .expect(200),
    ]);
    const oceania = new Set(
      (
        countriesRes.body as {
          isoAlpha3: string;
          continent: { code: string };
        }[]
      )
        .filter((c) => c.continent.code === 'oceania')
        .map((c) => c.isoAlpha3),
    );
    const lesson = quizRes.body as LessonDto<ChoiceQuestionDto>;

    expect(lesson.continent).toEqual({ code: 'oceania', name: 'Oceanía' });
    expect(lesson.questions).toHaveLength(10);
    for (const q of lesson.questions) {
      expect(oceania.has(q.country.isoAlpha3)).toBe(true);
      expect(q.options).toHaveLength(4);
      expect(q.options.every((o) => oceania.has(o.id))).toBe(true);
      expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
    }
  });

  it('responde 404 con un continente que no existe y 400 sin continente', async () => {
    await request(app.getHttpServer())
      .get('/lessons/quiz?continent=atlantida')
      .expect(404);
    await request(app.getHttpServer()).get('/lessons/quiz').expect(400);
  });

  it('GET /lessons/path arma el camino del continente, todo abierto sin sesión', async () => {
    const res = await request(app.getHttpServer())
      .get('/lessons/path?continent=america')
      .expect(200);
    const path = res.body as PathDto;

    expect(path.units.map((u) => u.code)).toEqual([
      'norteamerica-centroamerica',
      'caribe',
      'sudamerica',
    ]);
    const lessons = path.units.flatMap((u) => u.lessons);
    expect(lessons[0]).toMatchObject({
      key: 'norteamerica-centroamerica-elegir-1',
      status: 'current',
    });
    expect(lessons.slice(1).every((l) => l.status === 'available')).toBe(true);
    // Cada país sale una vez en elegir y una vez en escribir.
    const chosen = lessons
      .filter((l) => l.kind === 'elegir')
      .flatMap((l) => l.countries);
    expect(chosen).toHaveLength(35);
    expect(path.reviewsDue).toBe(0);
  });

  it('GET /lessons/path/:key arma la partida de esa lección', async () => {
    const res = await request(app.getHttpServer())
      .get('/lessons/path/sudamerica-escribir-1')
      .expect(200);
    const lesson = res.body as LessonDto;
    expect(lesson.pathLesson).toMatchObject({
      kind: 'escribir',
      unit: { code: 'sudamerica', name: expect.any(String) },
    });
    expect(lesson.questions.length).toBeGreaterThan(0);
    expect(lesson.questions.every((q) => q.type === 'write-capital')).toBe(
      true,
    );
    await request(app.getHttpServer())
      .get('/lessons/path/sudamerica-elegir-99')
      .expect(404);
  });
});
