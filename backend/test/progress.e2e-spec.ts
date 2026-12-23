import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthRepository } from '../src/auth/auth.repository.js';
import { AuthService } from '../src/auth/auth.service.js';
import { migrate } from '../src/database/migrate.js';
import { seedCountries } from '../src/database/seeds/seed-countries.js';
import type { QuizLessonDto } from '../src/lessons/quiz.types.js';
import type {
  AnswerResultDto,
  CountryProgressDto,
} from '../src/progress/progress.types.js';

// Usa una base desechable: el test borra y recrea su esquema.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('Login y progreso (e2e, PostgreSQL)', () => {
  let app: INestApplication<App>;
  let client: Client;
  let cookie: string;

  beforeAll(async () => {
    client = new Client({ connectionString: databaseUrl });
    await client.connect();
    await migrate(client, { reset: true });
    await seedCountries(client);

    process.env.DATABASE_URL = databaseUrl;
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    // Lo mismo que hace el callback de Google, sin pasar por Google.
    const user = await app.get(AuthRepository).upsertGoogleUser({
      googleId: 'google-e2e',
      email: 'jugadora@example.com',
      displayName: 'Jugadora',
      avatarUrl: null,
    });
    const { token } = await app.get(AuthService).startSession(user.id);
    cookie = `rumbo_session=${token}`;
  });

  afterAll(async () => {
    await app?.close();
    await client?.end();
  });

  const http = () => request(app.getHttpServer());
  const answer = (body: Record<string, string>) =>
    http().post('/progress/answers').set('Cookie', cookie).send(body);

  it('sin sesión: /auth/me y /progress responden 401', async () => {
    await http().get('/auth/me').expect(401);
    await http().get('/progress').expect(401);
    await http().post('/progress/answers').send({}).expect(401);
  });

  it('sin credenciales de Google, /auth/google responde 503 con la pista', async () => {
    const res = await http().get('/auth/google').expect(503);
    expect(JSON.stringify(res.body)).toContain('GOOGLE_CLIENT_ID');
  });

  it('con sesión, /auth/me devuelve al jugador', async () => {
    const res = await http().get('/auth/me').set('Cookie', cookie).expect(200);
    expect(res.body).toMatchObject({
      email: 'jugadora@example.com',
      displayName: 'Jugadora',
    });
  });

  it('sin respuestas, el progreso está vacío', async () => {
    const res = await http().get('/progress').set('Cookie', cookie).expect(200);
    expect(res.body).toEqual([]);
  });

  it('guarda las respuestas y lo fallado vuelve en la lección siguiente', async () => {
    const first = (
      await http()
        .get('/lessons/quiz?continent=europa')
        .set('Cookie', cookie)
        .expect(200)
    ).body as QuizLessonDto;
    expect(first.questions.every((q) => !q.isReview)).toBe(true);

    const [missed, ...rest] = first.questions;
    const wrongOption = missed.options.find(
      (o) => o.id !== missed.correctOptionId,
    )!;
    const missedRes = await answer({
      lessonId: first.id,
      isoAlpha3: missed.country.isoAlpha3,
      questionType: missed.type,
      chosenOptionId: wrongOption.id,
    }).expect(200);
    expect(missedRes.body).toMatchObject({ correct: false, level: 0 });

    for (const q of rest) {
      const res = await answer({
        lessonId: first.id,
        isoAlpha3: q.country.isoAlpha3,
        questionType: q.type,
        chosenOptionId: q.correctOptionId,
      }).expect(200);
      expect((res.body as AnswerResultDto).level).toBe(1);
    }

    const progress = (
      await http().get('/progress').set('Cookie', cookie).expect(200)
    ).body as CountryProgressDto[];
    expect(progress).toHaveLength(first.questions.length);
    expect(progress).toContainEqual({
      isoAlpha3: missed.country.isoAlpha3,
      level: 0,
      isDue: true,
      correctCount: 0,
      answerCount: 1,
    });
    expect(progress).toContainEqual({
      isoAlpha3: rest[0].country.isoAlpha3,
      level: 1,
      isDue: false,
      correctCount: 1,
      answerCount: 1,
    });

    const next = (
      await http()
        .get('/lessons/quiz?continent=europa')
        .set('Cookie', cookie)
        .expect(200)
    ).body as QuizLessonDto;
    const review = next.questions.find(
      (q) => q.country.isoAlpha3 === missed.country.isoAlpha3,
    );
    expect(review?.isReview).toBe(true);
    // Los acertados hace un momento no tocan todavía (10 minutos).
    const answeredOk = new Set(rest.map((q) => q.country.isoAlpha3));
    expect(
      next.questions.some((q) => answeredOk.has(q.country.isoAlpha3)),
    ).toBe(false);
  });

  it('reenviar la misma respuesta no la cuenta dos veces', async () => {
    const body = {
      lessonId: '9c1d0f6e-2b4a-4e8f-8d3c-1a2b3c4d5e6f',
      isoAlpha3: 'CHL',
      questionType: 'capital-to-country',
      chosenOptionId: 'CHL',
    };
    await answer(body).expect(200);
    const again = await answer(body).expect(200);
    expect(again.body).toMatchObject({ level: 1 });

    const { rows } = await client.query<{
      answers: string;
      correct_count: number;
    }>(
      `SELECT (SELECT COUNT(*) FROM answers a WHERE a.country_id = m.country_id) AS answers,
              m.correct_count
       FROM country_mastery m JOIN countries c ON c.id = m.country_id
       WHERE c.iso_alpha3 = 'CHL'`,
    );
    expect(rows[0]).toEqual({ answers: '1', correct_count: 1 });
  });

  it('las respuestas del Mapa cuentan para el mismo dominio que Trivia', async () => {
    const body = { isoAlpha3: 'JPN', chosenOptionId: 'JPN' };
    await answer({
      ...body,
      lessonId: '1f0e6a52-5a0b-4c8e-9d6b-0a1b2c3d4e5f',
      questionType: 'capital-to-country',
    }).expect(200);
    const res = await answer({
      ...body,
      lessonId: '2f0e6a52-5a0b-4c8e-9d6b-0a1b2c3d4e5f',
      questionType: 'map',
    }).expect(200);
    expect(res.body).toMatchObject({ correct: true, level: 2 });
  });

  it('las capitales escritas cuentan para el mismo dominio, solo a la primera', async () => {
    const write = (typedAnswer: string) =>
      http().post('/lessons/write/answers').set('Cookie', cookie).send({
        lessonId: '3f0e6a52-5a0b-4c8e-9d6b-0a1b2c3d4e5f',
        isoAlpha3: 'JPN',
        typedAnswer,
      });
    const first = await write('tokyo').expect(200);
    expect(first.body).toMatchObject({ verdict: 'correct', level: 3 });
    const again = await write('').expect(200);
    expect(again.body).toMatchObject({ verdict: 'wrong', level: 3 });
  });

  it('las banderas tienen su propio dominio, separado del de las capitales', async () => {
    const progressOf = async (query: string) =>
      (await http().get(`/progress${query}`).set('Cookie', cookie).expect(200))
        .body as CountryProgressDto[];
    const capitalsBefore = await progressOf('');
    expect(await progressOf('?topic=flag')).toEqual([]);

    const flag = {
      lessonId: '4f0e6a52-5a0b-4c8e-9d6b-0a1b2c3d4e5f',
      isoAlpha3: 'JPN',
      questionType: 'flag-to-country',
    };
    const missed = await answer({ ...flag, chosenOptionId: 'CHN' }).expect(200);
    expect(missed.body).toMatchObject({ correct: false, level: 0 });
    // Reenviarla no la cuenta otra vez.
    await answer({ ...flag, chosenOptionId: 'JPN' }).expect(200);

    expect(await progressOf('?topic=flag')).toEqual([
      {
        isoAlpha3: 'JPN',
        level: 0,
        isDue: true,
        correctCount: 0,
        answerCount: 1,
      },
    ]);
    expect(await progressOf('?topic=capital')).toEqual(capitalsBefore);

    const lesson = (
      await http()
        .get('/lessons/flags?continent=asia')
        .set('Cookie', cookie)
        .expect(200)
    ).body as QuizLessonDto;
    // Japón es el único repaso: lo aprendido en capitales no cuenta aquí.
    expect(
      lesson.questions
        .filter((q) => q.isReview)
        .map((q) => q.country.isoAlpha3),
    ).toEqual(['JPN']);
    await http().get('/progress?topic=otro').set('Cookie', cookie).expect(400);
  });

  it('valida el cuerpo y responde 404 con un país inexistente', async () => {
    await answer({ lessonId: 'x' }).expect(400);
    await answer({
      lessonId: '9c1d0f6e-2b4a-4e8f-8d3c-1a2b3c4d5e6f',
      isoAlpha3: 'XXX',
      questionType: 'capital-to-country',
      chosenOptionId: 'XXX',
    }).expect(404);
  });

  it('cerrar sesión invalida la cookie', async () => {
    await http().post('/auth/logout').set('Cookie', cookie).expect(204);
    await http().get('/auth/me').set('Cookie', cookie).expect(401);
  });
});
