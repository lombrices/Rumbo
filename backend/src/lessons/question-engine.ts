import { normalizeAnswer } from '../countries/answer-normalization.js';
import { shuffle, type Random } from '../common/random.js';
import type { CountryDto } from '../countries/country.types.js';
import type { LessonTarget } from '../progress/mastery-rules.js';
import type {
  ChoiceQuestionDto,
  ChoiceQuestionType,
  PathLessonKind,
  QuestionDto,
  QuizOptionDto,
  WriteQuestionDto,
} from './lesson.types.js';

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
): ChoiceQuestionDto[] {
  assertPoolSize(pool, optionCount);
  const types = shuffle(
    targets.map<ChoiceQuestionType>((_, i) =>
      i % 2 === 0 ? 'country-to-capital' : 'capital-to-country',
    ),
    random,
  );

  return targets.map((target, i) =>
    buildQuestion(target, types[i], pool, optionCount, random, i),
  );
}

/**
 * Preguntas de una lección del camino. En "elegir", cada país sale dos veces:
 * primero todos en "país → capital" y después todos en "capital → país". En
 * "escribir", cada país sale una vez. Siempre en orden al azar.
 */
export function buildPathQuestions(
  kind: PathLessonKind,
  countries: CountryDto[],
  pool: CountryDto[],
  { optionCount = OPTION_COUNT, random = Math.random }: QuizOptions = {},
): QuestionDto[] {
  const targets = (list: CountryDto[]) =>
    list.map((country) => ({ country, isReview: false }));
  if (kind === 'escribir') {
    return targets(shuffle(countries, random)).map((target, i) =>
      buildWriteQuestion(target, i),
    );
  }
  assertPoolSize(pool, optionCount);
  const first = shuffle(countries, random);
  const second = shuffle(countries, random);
  // Que el mismo país no salga dos veces seguidas al cambiar de ronda.
  if (second.length > 1 && second[0] === first[first.length - 1]) {
    second.push(second.shift()!);
  }
  return [
    ...targets(first).map((t) => ({ t, type: 'country-to-capital' as const })),
    ...targets(second).map((t) => ({ t, type: 'capital-to-country' as const })),
  ].map(({ t, type }, i) =>
    buildQuestion(t, type, pool, optionCount, random, i),
  );
}

function buildWriteQuestion(
  { country, isReview }: LessonTarget,
  index: number,
): WriteQuestionDto {
  return {
    id: `${index + 1}-${country.isoAlpha3}`,
    type: 'write-capital',
    isReview,
    country: summary(country),
    capital: primaryCapital(country),
  };
}

function assertPoolSize(pool: CountryDto[], optionCount: number) {
  if (pool.length < optionCount) {
    throw new Error(
      `Se necesitan al menos ${optionCount} países para armar preguntas; hay ${pool.length}.`,
    );
  }
}

function summary(country: CountryDto) {
  return {
    isoAlpha3: country.isoAlpha3,
    name: country.name,
    flagCode: country.flagCode,
  };
}

function buildQuestion(
  { country, isReview }: LessonTarget,
  type: ChoiceQuestionType,
  pool: CountryDto[],
  optionCount: number,
  random: Random,
  index: number,
): ChoiceQuestionDto {
  const toOption = (c: CountryDto): QuizOptionDto =>
    type === 'country-to-capital'
      ? { id: c.isoAlpha3, label: primaryCapital(c), flagCode: null }
      : { id: c.isoAlpha3, label: c.name, flagCode: c.flagCode };

  const correct = toOption(country);
  const distractors = rankDistractors(country, pool, random)
    .map(toOption)
    // Una opción no puede verse igual que otra (dos capitales homónimas, por ejemplo).
    .filter(uniqueBy((o) => normalizeAnswer(o.label), [correct]))
    .slice(0, optionCount - 1);

  return {
    id: `${index + 1}-${country.isoAlpha3}`,
    type,
    isReview,
    country: summary(country),
    capital: primaryCapital(country),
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
