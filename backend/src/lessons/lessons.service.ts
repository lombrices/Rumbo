import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service.js';
import type { CountryDto } from '../countries/country.types.js';
import {
  selectLessonTargets,
  type LessonTarget,
} from '../progress/mastery-rules.js';
import { ProgressService } from '../progress/progress.service.js';
import {
  buildMapQuestions,
  buildQuizQuestions,
  LESSON_SIZE,
} from './question-engine.js';
import type { MapLessonDto, QuizLessonDto } from './quiz.types.js';

@Injectable()
export class LessonsService {
  constructor(
    private readonly countries: CountriesService,
    private readonly progress: ProgressService,
  ) {}

  /** Lección de Trivia (opción múltiple) de un continente. */
  async createQuiz(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<QuizLessonDto> {
    const { countries, targets } = await this.selectTargets(
      continentCode,
      userId,
      now,
    );
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      questions: buildQuizQuestions(targets, countries),
    };
  }

  /** Lección de Mapa de un continente: ubicar el país de cada capital. */
  async createMap(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<MapLessonDto> {
    const { countries, targets } = await this.selectTargets(
      continentCode,
      userId,
      now,
    );
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      questions: buildMapQuestions(targets),
    };
  }

  /**
   * Países de un continente y los elegidos para una lección. Con `userId`, se
   * eligen según su dominio (repasos pendientes primero, después nuevos); sin
   * sesión, todos son nuevos y salen al azar.
   */
  private async selectTargets(
    continentCode: string,
    userId: string | null,
    now: Date,
  ): Promise<{ countries: CountryDto[]; targets: LessonTarget[] }> {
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
    return { countries, targets };
  }
}
