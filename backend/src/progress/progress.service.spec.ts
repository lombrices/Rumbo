import { NotFoundException } from '@nestjs/common';
import type { MasteryState } from './mastery-rules.js';
import type { ProgressRepository } from './progress.repository.js';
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
