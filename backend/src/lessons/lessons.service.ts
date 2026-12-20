import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CountriesService } from '../countries/countries.service.js';
import type { CountryDto } from '../countries/country.types.js';
import { selectLessonTargets } from '../progress/mastery-rules.js';
import { ProgressService } from '../progress/progress.service.js';
import { checkWrittenCapital, type WriteCheck } from './answer-check.js';
import type { AnswerInput, AnswerResultDto } from './answer-input.js';
import type { ChoiceQuestionDto, LessonDto, PathDto } from './lesson.types.js';
import { buildPath, buildPathLessons, type PathLesson } from './path.js';
import {
  buildPathQuestions,
  buildQuizQuestions,
  LESSON_SIZE,
  primaryCapital,
} from './question-engine.js';

/** Clave de una lección del camino: "<región>-elegir-<n>" o "<región>-escribir-<n>". */
const LESSON_KEY = /^([a-z0-9-]+)-(?:elegir|escribir)-[0-9]+$/;

@Injectable()
export class LessonsService {
  constructor(
    private readonly countries: CountriesService,
    private readonly progress: ProgressService,
  ) {}

  /** Camino de lecciones de un continente, con el avance del jugador si tiene sesión. */
  async getPath(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<PathDto> {
    const [countries, completed, mastery] = await Promise.all([
      this.continentCountries(continentCode),
      userId ? this.progress.findCompletedLessons(userId) : null,
      userId ? this.progress.findMastery(userId) : null,
    ]);
    const reviewsDue = countries.filter((c) => {
      const state = mastery?.get(c.isoAlpha3);
      return state !== undefined && state.dueAt.getTime() <= now.getTime();
    }).length;
    return buildPath(
      buildPathLessons(countries),
      countries[0].continent,
      completed,
      reviewsDue,
    );
  }

  /**
   * Partida de una lección del camino. Con sesión, responde 403 si todavía no
   * está abierta (falta terminar la anterior).
   */
  async createPathLesson(
    key: string,
    userId: string | null = null,
  ): Promise<LessonDto> {
    const { countries, lessons, index } = await this.findPathLesson(key);
    if (userId) await this.assertUnlocked(userId, lessons, index);
    const lesson = lessons[index];
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      pathLesson: {
        key: lesson.key,
        kind: lesson.kind,
        title: lesson.title,
        unit: lesson.unit,
        nextKey: lessons[index + 1]?.key ?? null,
      },
      questions: buildPathQuestions(lesson.kind, lesson.countries, countries),
    };
  }

  /**
   * Marca como terminada una lección del camino: 404 si la clave no existe y
   * 403 si todavía no estaba abierta.
   */
  async completePathLesson(userId: string, key: string): Promise<void> {
    const { lessons, index } = await this.findPathLesson(key);
    await this.assertUnlocked(userId, lessons, index);
    await this.progress.recordLessonCompletion(userId, key);
  }

  /** Abierta: es la primera, ya la terminó, o terminó la anterior. */
  private async assertUnlocked(
    userId: string,
    lessons: PathLesson[],
    index: number,
  ): Promise<void> {
    if (index === 0) return;
    const completed = await this.progress.findCompletedLessons(userId);
    if (
      !completed.has(lessons[index].key) &&
      !completed.has(lessons[index - 1].key)
    ) {
      throw new ForbiddenException(
        'Esta lección todavía está bloqueada: termina la anterior.',
      );
    }
  }

  /**
   * Lección de repaso de un continente. Con `userId`, los países se eligen
   * según su dominio (repasos pendientes primero, después nuevos); sin
   * sesión, todos son nuevos y salen al azar.
   */
  async createQuiz(
    continentCode: string,
    userId: string | null = null,
    now = new Date(),
  ): Promise<LessonDto<ChoiceQuestionDto>> {
    const [countries, mastery] = await Promise.all([
      this.continentCountries(continentCode),
      userId ? this.progress.findMastery(userId) : new Map(),
    ]);
    const targets = selectLessonTargets(countries, mastery, {
      size: LESSON_SIZE,
      now,
    });
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      pathLesson: null,
      questions: buildQuizQuestions(targets, countries),
    };
  }

  /**
   * Corrige el primer intento de una pregunta y, con sesión, lo guarda y
   * actualiza el dominio del país. En opción múltiple, la correcta es siempre
   * el país preguntado; lo escrito se revisa con tolerancia (ver answer-check).
   */
  async answer(
    input: AnswerInput,
    userId: string | null,
  ): Promise<AnswerResultDto> {
    const country = await this.countries.findOne(input.isoAlpha3);
    if (!country) {
      throw new NotFoundException(`No existe el país "${input.isoAlpha3}".`);
    }
    const check: WriteCheck =
      input.questionType === 'write-capital'
        ? checkWrittenCapital(country, input.typedAnswer)
        : input.chosenOptionId === input.isoAlpha3
          ? { verdict: 'correct', matchedCapital: null }
          : { verdict: 'wrong', matchedCapital: null };
    const correct = check.verdict !== 'wrong';
    const state = userId
      ? await this.progress.recordAnswer(userId, {
          lessonId: input.lessonId,
          isoAlpha3: input.isoAlpha3,
          questionType: input.questionType,
          correct,
        })
      : null;
    return {
      isoAlpha3: input.isoAlpha3,
      correct,
      verdict: check.verdict,
      capital: primaryCapital(country),
      matchedCapital: check.matchedCapital,
      level: state?.level ?? null,
      dueAt: state?.dueAt.toISOString() ?? null,
    };
  }

  private async continentCountries(code: string): Promise<CountryDto[]> {
    const countries = await this.countries.findAll(code);
    if (countries.length === 0) {
      throw new NotFoundException(`No existe el continente "${code}".`);
    }
    return countries;
  }

  /** Busca la lección en el camino de su continente (la región viene en la clave). */
  private async findPathLesson(key: string) {
    const notFound = new NotFoundException(`No existe la lección "${key}".`);
    const regionCode = LESSON_KEY.exec(key)?.[1];
    if (!regionCode) throw notFound;
    const all = await this.countries.findAll();
    const continent = all.find((c) => c.region.code === regionCode)?.continent;
    if (!continent) throw notFound;
    const countries = all.filter((c) => c.continent.code === continent.code);
    const lessons = buildPathLessons(countries);
    const index = lessons.findIndex((l) => l.key === key);
    if (index === -1) throw notFound;
    return { countries, lessons, index };
  }
}
