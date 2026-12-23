import { Injectable, NotFoundException } from '@nestjs/common';
import { applyAnswer, isDue, type MasteryState } from './mastery-rules.js';
import { ProgressRepository } from './progress.repository.js';
import type {
  AnswerInput,
  AnswerResultDto,
  CountryProgressDto,
  GradedAnswer,
  MasteryTopic,
} from './progress.types.js';

@Injectable()
export class ProgressService {
  constructor(private readonly repository: ProgressRepository) {}

  findMastery(
    userId: string,
    topic: MasteryTopic,
  ): Promise<Map<string, MasteryState>> {
    return this.repository.findMastery(userId, topic);
  }

  /** Dominio de cada país que el jugador ya respondió; los demás no aparecen. */
  async getProgress(
    userId: string,
    topic: MasteryTopic = 'capital',
    now = new Date(),
  ): Promise<CountryProgressDto[]> {
    const mastery = await this.repository.findMastery(userId, topic);
    return [...mastery].map(([isoAlpha3, state]) => ({
      isoAlpha3,
      level: state.level,
      isDue: isDue(state, now),
      correctCount: state.correctCount,
      answerCount: state.correctCount + state.wrongCount,
    }));
  }

  /**
   * Registra el primer intento de una pregunta de elegir (Trivia, Mapa o Banderas).
   * El acierto se decide aquí: la opción correcta es siempre el país preguntado.
   */
  recordAnswer(
    userId: string,
    { chosenOptionId, ...answer }: AnswerInput,
    now = new Date(),
  ): Promise<AnswerResultDto> {
    const correct = chosenOptionId === answer.isoAlpha3;
    return this.saveAnswer(userId, { ...answer, correct }, now);
  }

  /** Guarda un primer intento ya corregido y sube o baja el dominio del país. */
  async saveAnswer(
    userId: string,
    answer: GradedAnswer,
    now = new Date(),
  ): Promise<AnswerResultDto> {
    const { isoAlpha3, correct } = answer;
    const state = await this.repository.recordAnswer(
      {
        ...answer,
        userId,
        answeredAt: now,
      },
      (previous) => applyAnswer(previous, correct, now),
    );
    if (!state) {
      throw new NotFoundException(`No existe el país "${isoAlpha3}".`);
    }
    return {
      isoAlpha3,
      correct,
      level: state.level,
      dueAt: state.dueAt.toISOString(),
    };
  }
}
