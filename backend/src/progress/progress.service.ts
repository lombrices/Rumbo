import { Injectable, NotFoundException } from '@nestjs/common';
import { applyAnswer, type MasteryState } from './mastery-rules.js';
import { ProgressRepository } from './progress.repository.js';
import type { AnswerInput, AnswerResultDto } from './progress.types.js';

@Injectable()
export class ProgressService {
  constructor(private readonly repository: ProgressRepository) {}

  findMastery(userId: string): Promise<Map<string, MasteryState>> {
    return this.repository.findMastery(userId);
  }

  /**
   * Registra el primer intento de una pregunta y sube o baja el dominio del país.
   * El acierto se decide aquí: la opción correcta es siempre el país preguntado.
   */
  async recordAnswer(
    userId: string,
    input: AnswerInput,
    now = new Date(),
  ): Promise<AnswerResultDto> {
    const correct = input.chosenOptionId === input.isoAlpha3;
    const state = await this.repository.recordAnswer(
      {
        userId,
        lessonId: input.lessonId,
        isoAlpha3: input.isoAlpha3,
        questionType: input.questionType,
        correct,
        answeredAt: now,
      },
      (previous) => applyAnswer(previous, correct, now),
    );
    if (!state) {
      throw new NotFoundException(`No existe el país "${input.isoAlpha3}".`);
    }
    return {
      isoAlpha3: input.isoAlpha3,
      correct,
      level: state.level,
      dueAt: state.dueAt.toISOString(),
    };
  }
}
