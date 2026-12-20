import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service.js';
import { selectLessonTargets } from '../progress/mastery-rules.js';
import { ProgressService } from '../progress/progress.service.js';
import { buildQuizQuestions, LESSON_SIZE } from './question-engine.js';
import type { QuizLessonDto } from './quiz.types.js';

@Injectable()
export class LessonsService {
  constructor(
    private readonly countries: CountriesService,
    private readonly progress: ProgressService,
  ) {}

  /**
   * Lección de opción múltiple de un continente. Con `userId`, los países se
   * eligen según su dominio (repasos pendientes primero, después nuevos); sin
   * sesión, todos son nuevos y salen al azar.
   */
  async createQuiz(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<QuizLessonDto> {
    const [countries, mastery] = await Promise.all([
      this.countries.findAll(continentCode),
      userId ? this.progress.findMastery(userId) : new Map(),
    ]);
    if (countries.length === 0) {
      throw new NotFoundException(
        `No existe el continente "${continentCode}".`,
      );
    }
    const targets = selectLessonTargets(countries, mastery, {
      size: LESSON_SIZE,
      now,
    });
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      questions: buildQuizQuestions(targets, countries),
    };
  }
}
