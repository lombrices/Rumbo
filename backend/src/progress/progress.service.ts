import { Injectable, NotFoundException } from '@nestjs/common';
import { applyAnswer, type MasteryState } from './mastery-rules.js';
import { ProgressRepository } from './progress.repository.js';
import type { GradedAnswer } from './progress.types.js';

@Injectable()
export class ProgressService {
  constructor(private readonly repository: ProgressRepository) {}

  findMastery(userId: string): Promise<Map<string, MasteryState>> {
    return this.repository.findMastery(userId);
  }

  /** Lecciones del camino que el jugador ya terminó (sus claves). */
  findCompletedLessons(userId: string): Promise<Set<string>> {
    return this.repository.findCompletedLessons(userId);
  }

  /** Marca una lección del camino como terminada; repetirla no cambia nada. */
  recordLessonCompletion(
    userId: string,
    lessonKey: string,
    now = new Date(),
  ): Promise<void> {
    return this.repository.recordLessonCompletion(userId, lessonKey, now);
  }

  /** Registra el primer intento de una pregunta y sube o baja el dominio del país. */
  async recordAnswer(
    userId: string,
    answer: GradedAnswer,
    now = new Date(),
  ): Promise<MasteryState> {
    const state = await this.repository.recordAnswer(
      { ...answer, userId, answeredAt: now },
      (previous) => applyAnswer(previous, answer.correct, now),
    );
    if (!state) {
      throw new NotFoundException(`No existe el país "${answer.isoAlpha3}".`);
    }
    return state;
  }
}
