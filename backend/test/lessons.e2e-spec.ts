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
  MapLessonDto,
  QuizLessonDto,
  WriteLessonDto,
} from '../src/lessons/quiz.types.js';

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
    const lesson = quizRes.body as QuizLessonDto;

    expect(lesson.continent).toEqual({ code: 'oceania', name: 'Oceanía' });
    expect(lesson.questions).toHaveLength(10);
    for (const q of lesson.questions) {
      expect(oceania.has(q.country.isoAlpha3)).toBe(true);
      expect(q.options).toHaveLength(4);
      expect(q.options.every((o) => oceania.has(o.id))).toBe(true);
      expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
    }
  });

  it('GET /lessons/flags arma 10 preguntas de banderas', async () => {
    const res = await request(app.getHttpServer())
      .get('/lessons/flags?continent=africa')
      .expect(200);
    const lesson = res.body as QuizLessonDto;

    expect(lesson.continent).toEqual({ code: 'africa', name: 'África' });
    expect(lesson.questions).toHaveLength(10);
    expect(lesson.questions.every((q) => q.type === 'flag-to-country')).toBe(
      true,
    );
    await request(app.getHttpServer()).get('/lessons/flags').expect(400);
  });

  it('GET /lessons/map arma 10 preguntas de ubicar países', async () => {
    const res = await request(app.getHttpServer())
      .get('/lessons/map?continent=africa')
      .expect(200);
    const lesson = res.body as MapLessonDto;

    expect(lesson.continent).toEqual({ code: 'africa', name: 'África' });
    expect(lesson.questions).toHaveLength(10);
    expect(lesson.questions.every((q) => q.type === 'map')).toBe(true);
    await request(app.getHttpServer()).get('/lessons/map').expect(400);
  });

  it('GET /lessons/write arma 10 preguntas y sin sesión corrige sin guardar', async () => {
    const res = await request(app.getHttpServer())
      .get('/lessons/write?continent=africa')
      .expect(200);
    const lesson = res.body as WriteLessonDto;
    expect(lesson.questions).toHaveLength(10);
    expect(lesson.questions.every((q) => q.type === 'write-capital')).toBe(
      true,
    );

    const answer = (isoAlpha3: string, typedAnswer: string) =>
      request(app.getHttpServer())
        .post('/lessons/write/answers')
        .send({ lessonId: lesson.id, isoAlpha3, typedAnswer });
    const ok = await answer('BOL', 'la paz').expect(200);
    expect(ok.body).toEqual({
      isoAlpha3: 'BOL',
      correct: true,
      verdict: 'correct',
      matchedCapital: 'La Paz',
      level: null,
    });
    const confused = await answer('VCT', 'Kingston').expect(200);
    expect(confused.body).toMatchObject({ verdict: 'wrong' });
    await answer('XXX', 'x').expect(404);
    await answer('BOL', 'a'.repeat(101)).expect(400);
  });

  it('responde 404 con un continente que no existe y 400 sin continente', async () => {
    await request(app.getHttpServer())
      .get('/lessons/quiz?continent=atlantida')
      .expect(404);
    await request(app.getHttpServer()).get('/lessons/quiz').expect(400);
  });
});
