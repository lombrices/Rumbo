import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service.js';
import type { CountryDto } from '../countries/country.types.js';
import {
  selectLessonTargets,
  type LessonTarget,
} from '../progress/mastery-rules.js';
import type { MasteryTopic } from '../progress/progress.types.js';
import { ProgressService } from '../progress/progress.service.js';
import { checkWrittenCapital } from './answer-check.js';
import {
  buildFlagQuestions,
  buildMapQuestions,
  buildQuizQuestions,
  buildWriteQuestions,
  LESSON_SIZE,
} from './question-engine.js';
import type {
  MapLessonDto,
  QuizLessonDto,
  WriteLessonDto,
  WriteResultDto,
} from './quiz.types.js';
import type { WriteAnswerInput } from './write-answer-input.js';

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

  /** Lección de Banderas de un continente: elegir el país de cada bandera. */
  async createFlags(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<QuizLessonDto> {
    const { countries, targets } = await this.selectTargets(
      continentCode,
      userId,
      now,
      'flag',
    );
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      questions: buildFlagQuestions(targets, countries),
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

  /** Lección de Escribir de un continente: escribir la capital de cada país. */
  async createWrite(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<WriteLessonDto> {
    const { countries, targets } = await this.selectTargets(
      continentCode,
      userId,
      now,
    );
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      questions: buildWriteQuestions(targets),
    };
  }

  /**
   * Corrige una capital escrita (ver answer-check) y, con sesión, la guarda.
   * Solo cuenta el primer intento: los reintentos de la misma lección no
   * cambian el dominio.
   */
  async answerWrite(
    { lessonId, isoAlpha3, typedAnswer }: WriteAnswerInput,
    userId: string | null = null,
  ): Promise<WriteResultDto> {
    const countries = await this.countries.findAll();
    const country = countries.find((c) => c.isoAlpha3 === isoAlpha3);
    if (!country) {
      throw new NotFoundException(`No existe el país "${isoAlpha3}".`);
    }
    const { verdict, matchedCapital } = checkWrittenCapital(
      country,
      typedAnswer,
      countries,
    );
    const correct = verdict !== 'wrong';
    const saved = userId
      ? await this.progress.saveAnswer(userId, {
          lessonId,
          isoAlpha3,
          questionType: 'write-capital',
          correct,
        })
      : null;
    return {
      isoAlpha3,
      correct,
      verdict,
      matchedCapital,
      level: saved?.level ?? null,
    };
  }

  /**
   * Países de un continente y los elegidos para una lección. Con `userId`, se
   * eligen según su dominio de `topic` (repasos pendientes primero, después nuevos); sin
   * sesión, todos son nuevos y salen al azar.
   */
  private async selectTargets(
    continentCode: string,
    userId: string | null,
    now: Date,
    topic: MasteryTopic = 'capital',
  ): Promise<{ countries: CountryDto[]; targets: LessonTarget[] }> {
    const [countries, mastery] = await Promise.all([
      this.countries.findAll(continentCode),
      userId ? this.progress.findMastery(userId, topic) : new Map(),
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
