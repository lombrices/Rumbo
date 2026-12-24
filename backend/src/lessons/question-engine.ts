import { normalizeAnswer } from '../countries/answer-normalization.js';
import { shuffle, type Random } from '../common/random.js';
import type { CountryDto } from '../countries/country.types.js';
import type { LessonTarget } from '../progress/mastery-rules.js';
import type {
  LessonQuestionDto,
  MapQuestionDto,
  QuizOptionDto,
  QuizQuestionDto,
  QuizQuestionType,
  TriviaQuestionType,
  WriteQuestionDto,
} from './quiz.types.js';

export interface QuizOptions {
  /** Opciones por pregunta, contando la correcta. */
  optionCount?: number;
  random?: Random;
}

export const LESSON_SIZE = 10;
export const OPTION_COUNT = 4;

/**
 * Arma las preguntas de opción múltiple para los países elegidos (`targets`).
 * Las opciones incorrectas salen de `pool` (normalmente el continente), y los
 * dos tipos de pregunta salen en partes iguales y en orden al azar.
 */
export function buildQuizQuestions(
  targets: LessonTarget[],
  pool: CountryDto[],
  { optionCount = OPTION_COUNT, random = Math.random }: QuizOptions = {},
): QuizQuestionDto[] {
  const types = shuffle(
    targets.map<TriviaQuestionType>((_, i) =>
      i % 2 === 0 ? 'country-to-capital' : 'capital-to-country',
    ),
    random,
  );

  return targets.map((target, i) =>
    buildQuestion(target, types[i], pool, optionCount, random, i),
  );
}

/**
 * Arma las preguntas del modo Banderas: ves una bandera y eliges el país. Las
 * opciones salen de `pool`, el continente, donde no hay dos banderas iguales
 * (las de Chad y Rumania, casi idénticas, nunca compiten).
 */
export function buildFlagQuestions(
  targets: LessonTarget[],
  pool: CountryDto[],
  { optionCount = OPTION_COUNT, random = Math.random }: QuizOptions = {},
): QuizQuestionDto[] {
  return targets.map((target, i) =>
    buildQuestion(target, 'flag-to-country', pool, optionCount, random, i),
  );
}

/** Arma las preguntas del modo Mapa: "¿Dónde está <capital>?" para cada país elegido. */
export function buildMapQuestions(targets: LessonTarget[]): MapQuestionDto[] {
  return targets.map((target, i) => ({
    ...baseQuestion(target, i),
    type: 'map',
  }));
}

/** Arma las preguntas del modo Escribir: "¿Cuál es la capital de <país>?". */
export function buildWriteQuestions(
  targets: LessonTarget[],
): WriteQuestionDto[] {
  return targets.map((target, i) => ({
    ...baseQuestion(target, i),
    type: 'write-capital',
  }));
}

function baseQuestion(
  { country, isReview }: LessonTarget,
  index: number,
): Omit<LessonQuestionDto, 'type'> {
  return {
    id: `${index + 1}-${country.isoAlpha3}`,
    isReview,
    country: {
      isoAlpha3: country.isoAlpha3,
      name: country.name,
      flagCode: country.flagCode,
    },
    capital: primaryCapital(country),
  };
}

function buildQuestion(
  target: LessonTarget,
  type: QuizQuestionType,
  pool: CountryDto[],
  optionCount: number,
  random: Random,
  index: number,
): QuizQuestionDto {
  if (pool.length < optionCount) {
    throw new Error(
      `Se necesitan al menos ${optionCount} países para armar preguntas; hay ${pool.length}.`,
    );
  }
  const { country } = target;
  const toOption = (c: CountryDto): QuizOptionDto => ({
    id: c.isoAlpha3,
    label: type === 'country-to-capital' ? primaryCapital(c) : c.name,
    // En las demás, la bandera sería la respuesta o la delataría.
    flagCode: type === 'capital-to-country' ? c.flagCode : null,
  });

  const correct = toOption(country);
  const distractors = rankDistractors(country, pool, random)
    .map(toOption)
    // Una opción no puede verse igual que otra (dos capitales homónimas, por ejemplo).
    .filter(uniqueBy((o) => normalizeAnswer(o.label), [correct]))
    .slice(0, optionCount - 1);

  return {
    ...baseQuestion(target, index),
    type,
    options: shuffle([correct, ...distractors], random),
    correctOptionId: correct.id,
  };
}

/**
 * Ordena los candidatos a opción incorrecta: primero, al azar, los de la misma
 * región, que son los que más se confunden; después, al azar, el resto del grupo.
 */
function rankDistractors(
  country: CountryDto,
  pool: CountryDto[],
  random: Random,
): CountryDto[] {
  const others = pool.filter((c) => c.isoAlpha3 !== country.isoAlpha3);
  const sameRegion = others.filter(
    (c) => c.region.code === country.region.code,
  );
  const rest = others.filter((c) => c.region.code !== country.region.code);
  return [...shuffle(sameRegion, random), ...shuffle(rest, random)];
}

export function primaryCapital(country: CountryDto): string {
  const capital =
    country.capitals.find((c) => c.isPrimary) ?? country.capitals[0];
  if (!capital) {
    throw new Error(`El país ${country.isoAlpha3} no tiene capital.`);
  }
  return capital.name;
}

function uniqueBy<T>(key: (item: T) => string, seed: T[]) {
  const seen = new Set(seed.map(key));
  return (item: T) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  };
}
