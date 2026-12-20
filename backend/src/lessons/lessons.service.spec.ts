import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { CountriesService } from '../countries/countries.service.js';
import type { ProgressService } from '../progress/progress.service.js';
import type { CountryDto } from '../countries/country.types.js';
import { LessonsService } from './lessons.service.js';

const country = (iso: string): CountryDto => ({
  isoAlpha3: iso,
  isoAlpha2: iso.slice(0, 2),
  flagCode: iso.slice(0, 2).toLowerCase(),
  name: `País ${iso}`,
  officialName: `República de ${iso}`,
  continent: { code: 'oceania', name: 'Oceanía' },
  region: { code: 'polinesia', name: 'Polinesia' },
  capitals: [{ name: `Capital ${iso}`, isPrimary: true, acceptedVariants: [] }],
  latitude: 0,
  longitude: 0,
  areaKm2: 1,
  mapShapeId: null,
});

function setup(isos: string[], mastery = new Map()) {
  const all = isos.map(country);
  const countries = {
    findAll: vi.fn().mockResolvedValue(all),
    findOne: vi.fn((iso: string) =>
      Promise.resolve(all.find((c) => c.isoAlpha3 === iso) ?? null),
    ),
  };
  const progress = {
    findMastery: vi.fn().mockResolvedValue(mastery),
    findCompletedLessons: vi.fn().mockResolvedValue(new Set<string>()),
    recordAnswer: vi.fn().mockResolvedValue({
      level: 1,
      dueAt: new Date('2026-12-20T12:10:00Z'),
    }),
    recordLessonCompletion: vi.fn().mockResolvedValue(undefined),
  };
  const service = new LessonsService(
    countries as unknown as CountriesService,
    progress as unknown as ProgressService,
  );
  return { service, countries, progress };
}

describe('LessonsService', () => {
  it('arma una lección con los países del continente pedido', async () => {
    const { service, countries, progress } = setup([
      'AAA',
      'BBB',
      'CCC',
      'DDD',
      'EEE',
    ]);

    const lesson = await service.createQuiz('oceania');

    expect(countries.findAll).toHaveBeenCalledWith('oceania');
    expect(progress.findMastery).not.toHaveBeenCalled();
    expect(lesson.continent).toEqual({ code: 'oceania', name: 'Oceanía' });
    expect(lesson.questions).toHaveLength(5);
    expect(lesson.questions.every((q) => !q.isReview)).toBe(true);
    expect(lesson.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('con sesión, usa el dominio del jugador para elegir los países', async () => {
    const now = new Date('2026-12-20T12:00:00Z');
    const isos = Array.from(
      { length: 30 },
      (_, i) => `P${String(i).padStart(2, '0')}`,
    );
    const failed = new Map([['P07', { level: 0, dueAt: now }]]);
    const { service, progress } = setup(isos, failed);

    const lesson = await service.createQuiz('oceania', 'user-1', now);

    expect(progress.findMastery).toHaveBeenCalledWith('user-1');
    const review = lesson.questions.find((q) => q.country.isoAlpha3 === 'P07');
    expect(review?.isReview).toBe(true);
  });

  it('responde 404 si el continente no existe', async () => {
    const { service } = setup([]);

    await expect(service.createQuiz('atlantida')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  describe('camino', () => {
    const isos = ['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF'];

    it('arma la partida de una lección del camino con la siguiente', async () => {
      const { service } = setup(isos);
      const lesson = await service.createPathLesson('polinesia-elegir-1');
      expect(lesson.pathLesson).toEqual({
        key: 'polinesia-elegir-1',
        kind: 'elegir',
        title: 'Elegir 1',
        unit: { code: 'polinesia', name: 'Polinesia' },
        nextKey: 'polinesia-elegir-2',
      });
      expect(lesson.questions).toHaveLength(6);
    });

    it('la última lección no tiene siguiente', async () => {
      const { service } = setup(isos);
      const lesson = await service.createPathLesson('polinesia-escribir-1');
      expect(lesson.pathLesson?.nextKey).toBeNull();
      expect(lesson.questions.every((q) => q.type === 'write-capital')).toBe(
        true,
      );
    });

    it.each(['polinesia-elegir-9', 'atlantida-elegir-1', 'cualquier-cosa'])(
      'responde 404 con la lección "%s"',
      async (key) => {
        const { service, progress } = setup(isos);
        await expect(service.createPathLesson(key)).rejects.toBeInstanceOf(
          NotFoundException,
        );
        await expect(
          service.completePathLesson('user-1', key),
        ).rejects.toBeInstanceOf(NotFoundException);
        expect(progress.recordLessonCompletion).not.toHaveBeenCalled();
      },
    );

    it('con sesión, no deja jugar ni terminar una lección bloqueada', async () => {
      const { service, progress } = setup(isos);
      await expect(
        service.createPathLesson('polinesia-elegir-2', 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.completePathLesson('user-1', 'polinesia-escribir-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(progress.recordLessonCompletion).not.toHaveBeenCalled();

      progress.findCompletedLessons.mockResolvedValue(
        new Set(['polinesia-elegir-1']),
      );
      await service.completePathLesson('user-1', 'polinesia-elegir-2');
      expect(progress.recordLessonCompletion).toHaveBeenCalledWith(
        'user-1',
        'polinesia-elegir-2',
      );
      // La primera siempre está abierta, y sin sesión todas.
      await expect(
        service.createPathLesson('polinesia-elegir-1', 'user-1'),
      ).resolves.toBeDefined();
      await expect(
        service.createPathLesson('polinesia-escribir-1'),
      ).resolves.toBeDefined();
    });

    it('cuenta los repasos pendientes del continente', async () => {
      const now = new Date('2026-12-20T12:00:00Z');
      const mastery = new Map([
        ['AAA', { level: 0, dueAt: now }],
        ['BBB', { level: 3, dueAt: new Date('2026-12-25T00:00:00Z') }],
      ]);
      const { service } = setup(isos, mastery);
      const path = await service.getPath('oceania', 'user-1', now);
      expect(path.reviewsDue).toBe(1);
      expect(path.units[0].lessons[0].status).toBe('current');
    });
  });

  describe('answer', () => {
    const lessonId = '0b6f3c1e-7a52-4d2b-9a43-2f1c8e7d6b5a';

    it('sin sesión corrige pero no guarda', async () => {
      const { service, progress } = setup(['AAA']);
      const result = await service.answer(
        {
          lessonId,
          isoAlpha3: 'AAA',
          questionType: 'write-capital',
          typedAnswer: 'capital aaa',
        },
        null,
      );
      expect(result).toEqual({
        isoAlpha3: 'AAA',
        correct: true,
        verdict: 'correct',
        capital: 'Capital AAA',
        matchedCapital: 'Capital AAA',
        level: null,
        dueAt: null,
      });
      expect(progress.recordAnswer).not.toHaveBeenCalled();
    });

    it('con sesión guarda el "casi" como acierto', async () => {
      const { service, progress } = setup(['AAA']);
      const result = await service.answer(
        {
          lessonId,
          isoAlpha3: 'AAA',
          questionType: 'write-capital',
          typedAnswer: 'capitl aaa',
        },
        'user-1',
      );
      expect(result).toMatchObject({ verdict: 'almost', level: 1 });
      expect(progress.recordAnswer).toHaveBeenCalledWith('user-1', {
        lessonId,
        isoAlpha3: 'AAA',
        questionType: 'write-capital',
        correct: true,
      });
    });

    it('en opción múltiple, la correcta es el país preguntado', async () => {
      const { service } = setup(['AAA']);
      const wrong = await service.answer(
        {
          lessonId,
          isoAlpha3: 'AAA',
          questionType: 'country-to-capital',
          chosenOptionId: 'BBB',
        },
        'user-1',
      );
      expect(wrong).toMatchObject({ correct: false, verdict: 'wrong' });
    });

    it('responde 404 si el país no existe', async () => {
      const { service } = setup(['AAA']);
      await expect(
        service.answer(
          {
            lessonId,
            isoAlpha3: 'ZZZ',
            questionType: 'country-to-capital',
            chosenOptionId: 'ZZZ',
          },
          null,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
