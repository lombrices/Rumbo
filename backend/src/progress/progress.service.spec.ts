import { NotFoundException } from '@nestjs/common';
import type { MasteryState } from './mastery-rules.js';
import type {
  CountryMastery,
  ProgressRepository,
} from './progress.repository.js';
import { ProgressService } from './progress.service.js';

const now = new Date('2026-12-20T12:00:00Z');
const input = {
  lessonId: '0b6f3c1e-7a52-4d2b-9a43-2f1c8e7d6b5a',
  isoAlpha3: 'CHL',
  questionType: 'country-to-capital' as const,
};

function setup(previous?: MasteryState, exists = true) {
  const repository = {
    recordAnswer: vi.fn(
      (_answer, next: (p: MasteryState | undefined) => MasteryState) =>
        Promise.resolve(exists ? next(previous) : null),
    ),
  };
  return {
    repository,
    service: new ProgressService(repository as unknown as ProgressRepository),
  };
}

describe('ProgressService.getProgress', () => {
  it('marca los repasos cuya fecha ya llegó y cuenta aciertos e intentos', async () => {
    const at = (ms: number) => new Date(now.getTime() + ms);
    const repository = {
      findMastery: vi.fn(() =>
        Promise.resolve(
          new Map<string, CountryMastery>([
            ['CHL', { level: 5, dueAt: at(1), correctCount: 6, wrongCount: 1 }],
            ['ARG', { level: 5, dueAt: at(0), correctCount: 5, wrongCount: 0 }],
            [
              'PER',
              { level: 0, dueAt: at(-1), correctCount: 0, wrongCount: 2 },
            ],
          ]),
        ),
      ),
    };
    const service = new ProgressService(
      repository as unknown as ProgressRepository,
    );

    expect(await service.getProgress('user-1', 'flag', now)).toEqual([
      {
        isoAlpha3: 'CHL',
        level: 5,
        isDue: false,
        correctCount: 6,
        answerCount: 7,
      },
      {
        isoAlpha3: 'ARG',
        level: 5,
        isDue: true,
        correctCount: 5,
        answerCount: 5,
      },
      {
        isoAlpha3: 'PER',
        level: 0,
        isDue: true,
        correctCount: 0,
        answerCount: 2,
      },
    ]);
    expect(repository.findMastery).toHaveBeenCalledWith('user-1', 'flag');
  });
});

describe('ProgressService.recordAnswer', () => {
  it('decide el acierto en el servidor: la opción correcta es el país preguntado', async () => {
    const { service, repository } = setup();

    const result = await service.recordAnswer(
      'user-1',
      { ...input, chosenOptionId: 'CHL' },
      now,
    );

    expect(result).toEqual({
      isoAlpha3: 'CHL',
      correct: true,
      level: 1,
      dueAt: '2026-12-20T12:10:00.000Z',
    });
    expect(repository.recordAnswer).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        correct: true,
        answeredAt: now,
      }),
      expect.any(Function),
    );
  });

  it('un fallo baja el dominio', async () => {
    const { service } = setup({ level: 3, dueAt: now });

    const result = await service.recordAnswer(
      'user-1',
      { ...input, chosenOptionId: 'ARG' },
      now,
    );

    expect(result).toMatchObject({ correct: false, level: 1 });
  });

  it('responde 404 si el país no existe', async () => {
    const { service } = setup(undefined, false);

    await expect(
      service.recordAnswer('user-1', { ...input, chosenOptionId: 'CHL' }, now),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
