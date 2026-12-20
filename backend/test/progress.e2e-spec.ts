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
import type {
  ChoiceQuestionDto,
  LessonDto,
  PathDto,
} from '../src/lessons/lesson.types.js';
import type { AnswerResultDto } from '../src/lessons/answer-input.js';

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
    http().post('/lessons/answers').set('Cookie', cookie).send(body);

  it('sin sesión: /auth/me y /lessons/completions responden 401', async () => {
    await http().get('/auth/me').expect(401);
    await http()
      .post('/lessons/completions')
      .send({ lessonKey: 'europa-norte-elegir-1' })
      .expect(401);
  });

  it('sin sesión, /lessons/answers corrige pero no guarda', async () => {
    const res = await http()
      .post('/lessons/answers')
      .send({
        lessonId: '1c1d0f6e-2b4a-4e8f-8d3c-1a2b3c4d5e6f',
        isoAlpha3: 'HUN',
        questionType: 'write-capital',
        typedAnswer: 'budapets',
      })
      .expect(200);
    expect(res.body).toEqual({
      isoAlpha3: 'HUN',
      correct: true,
      verdict: 'almost',
      capital: 'Budapest',
      matchedCapital: 'Budapest',
      level: null,
      dueAt: null,
    });
    const { rows } = await client.query('SELECT 1 FROM answers');
    expect(rows).toHaveLength(0);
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

  it('guarda las respuestas y lo fallado vuelve en la lección siguiente', async () => {
    const first = (
      await http()
        .get('/lessons/quiz?continent=europa')
        .set('Cookie', cookie)
        .expect(200)
    ).body as LessonDto<ChoiceQuestionDto>;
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

    const next = (
      await http()
        .get('/lessons/quiz?continent=europa')
        .set('Cookie', cookie)
        .expect(200)
    ).body as LessonDto<ChoiceQuestionDto>;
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

  it('valida el cuerpo y responde 404 con un país inexistente', async () => {
    await answer({ lessonId: 'x' }).expect(400);
    await answer({
      lessonId: '9c1d0f6e-2b4a-4e8f-8d3c-1a2b3c4d5e6f',
      isoAlpha3: 'XXX',
      questionType: 'capital-to-country',
      chosenOptionId: 'XXX',
    }).expect(404);
  });

  it('escribir: guarda la respuesta escrita y acepta otras capitales del país', async () => {
    const res = await answer({
      lessonId: '2c1d0f6e-2b4a-4e8f-8d3c-1a2b3c4d5e6f',
      isoAlpha3: 'BOL',
      questionType: 'write-capital',
      typedAnswer: 'la paz',
    }).expect(200);
    expect(res.body).toMatchObject({
      correct: true,
      verdict: 'correct',
      capital: 'Sucre',
      matchedCapital: 'La Paz',
      level: 1,
    });
    const { rows } = await client.query<{ question_type: string }>(
      `SELECT a.question_type FROM answers a
       JOIN countries c ON c.id = a.country_id WHERE c.iso_alpha3 = 'BOL'`,
    );
    expect(rows).toEqual([{ question_type: 'write-capital' }]);
  });

  it('el camino se abre en orden al terminar lecciones', async () => {
    const path = async () =>
      (
        await http()
          .get('/lessons/path?continent=europa')
          .set('Cookie', cookie)
          .expect(200)
      ).body as PathDto;

    const before = await path();
    const [first, second, third] = before.units[0].lessons;
    expect([first.status, second.status, third.status]).toEqual([
      'current',
      'locked',
      'locked',
    ]);
    expect(before.reviewsDue).toBeGreaterThan(0);

    await http()
      .post('/lessons/completions')
      .set('Cookie', cookie)
      .send({ lessonKey: first.key })
      .expect(204);
    // Repetirla no la cuenta dos veces.
    await http()
      .post('/lessons/completions')
      .set('Cookie', cookie)
      .send({ lessonKey: first.key })
      .expect(204);

    const after = await path();
    expect(after.units[0].lessons.slice(0, 3).map((l) => l.status)).toEqual([
      'completed',
      'current',
      'locked',
    ]);
    expect(after.completedCount).toBe(1);

    await http()
      .post('/lessons/completions')
      .set('Cookie', cookie)
      .send({ lessonKey: 'atlantida-elegir-1' })
      .expect(404);
    // La tercera sigue bloqueada: no se puede jugar ni terminar.
    await http()
      .get(`/lessons/path/${third.key}`)
      .set('Cookie', cookie)
      .expect(403);
    await http()
      .post('/lessons/completions')
      .set('Cookie', cookie)
      .send({ lessonKey: third.key })
      .expect(403);
  });

  it('cerrar sesión invalida la cookie', async () => {
    await http().post('/auth/logout').set('Cookie', cookie).expect(204);
    await http().get('/auth/me').set('Cookie', cookie).expect(401);
  });
});
