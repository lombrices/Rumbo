import { NotFoundException } from '@nestjs/common';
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
  const countries = { findAll: vi.fn().mockResolvedValue(isos.map(country)) };
  const progress = {
    findMastery: vi.fn().mockResolvedValue(mastery),
    saveAnswer: vi.fn().mockResolvedValue({ level: 1 }),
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

    expect(progress.findMastery).toHaveBeenCalledWith('user-1', 'capital');
    const review = lesson.questions.find((q) => q.country.isoAlpha3 === 'P07');
    expect(review?.isReview).toBe(true);
  });

  it('arma una lección de Banderas con el dominio de las banderas', async () => {
    const now = new Date('2026-12-20T12:00:00Z');
    const { service, progress } = setup(
      ['AAA', 'BBB', 'CCC', 'DDD'],
      new Map([['BBB', { level: 0, dueAt: now }]]),
    );

    const lesson = await service.createFlags('oceania', 'user-1', now);

    expect(progress.findMastery).toHaveBeenCalledWith('user-1', 'flag');
    expect(lesson.questions).toHaveLength(4);
    expect(lesson.questions.every((q) => q.type === 'flag-to-country')).toBe(
      true,
    );
    const review = lesson.questions.find((q) => q.country.isoAlpha3 === 'BBB');
    expect(review?.isReview).toBe(true);
  });

  it('arma una lección de Mapa con el mismo criterio de repaso', async () => {
    const now = new Date('2026-12-20T12:00:00Z');
    const { service } = setup(
      ['AAA', 'BBB', 'CCC'],
      new Map([['BBB', { level: 0, dueAt: now }]]),
    );

    const lesson = await service.createMap('oceania', 'user-1', now);

    expect(lesson.continent).toEqual({ code: 'oceania', name: 'Oceanía' });
    expect(lesson.questions).toHaveLength(3);
    expect(lesson.questions.every((q) => q.type === 'map')).toBe(true);
    const review = lesson.questions.find((q) => q.country.isoAlpha3 === 'BBB');
    expect(review).toMatchObject({ capital: 'Capital BBB', isReview: true });
  });

  it('arma una lección de Escribir con el mismo criterio de repaso', async () => {
    const now = new Date('2026-12-20T12:00:00Z');
    const { service } = setup(
      ['AAA', 'BBB', 'CCC'],
      new Map([['BBB', { level: 0, dueAt: now }]]),
    );

    const lesson = await service.createWrite('oceania', 'user-1', now);

    expect(lesson.questions).toHaveLength(3);
    expect(lesson.questions.every((q) => q.type === 'write-capital')).toBe(
      true,
    );
    const review = lesson.questions.find((q) => q.country.isoAlpha3 === 'BBB');
    expect(review).toMatchObject({ capital: 'Capital BBB', isReview: true });
  });

  describe('answerWrite', () => {
    const lessonId = '0b6f3c1e-7a52-4d2b-9a43-2f1c8e7d6b5a';
    const written = (typedAnswer: string, isoAlpha3 = 'AAA') => ({
      lessonId,
      isoAlpha3,
      typedAnswer,
    });

    it('sin sesión corrige pero no guarda', async () => {
      const { service, progress } = setup(['AAA']);

      expect(await service.answerWrite(written('capital aaa'))).toEqual({
        isoAlpha3: 'AAA',
        correct: true,
        verdict: 'correct',
        matchedCapital: 'Capital AAA',
        level: null,
      });
      expect(progress.saveAnswer).not.toHaveBeenCalled();
    });

    it('con sesión guarda el "casi" como acierto', async () => {
      const { service, progress } = setup(['AAA']);

      const result = await service.answerWrite(written('capitl aaa'), 'user-1');

      expect(result).toMatchObject({ verdict: 'almost', level: 1 });
      expect(progress.saveAnswer).toHaveBeenCalledWith('user-1', {
        lessonId,
        isoAlpha3: 'AAA',
        questionType: 'write-capital',
        correct: true,
      });
    });

    it('responde 404 si el país no existe', async () => {
      const { service } = setup(['AAA']);

      await expect(
        service.answerWrite(written('x', 'ZZZ')),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  it('responde 404 si el continente no existe', async () => {
    const { service } = setup([]);

    await expect(service.createQuiz('atlantida')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.createFlags('atlantida')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.createWrite('atlantida')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.createMap('atlantida')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
