import { normalizeAnswer } from '../countries/answer-normalization.js';
import type { CountryDto } from '../countries/country.types.js';
import type {
  QuestionType,
  QuizOptionDto,
  QuizQuestionDto,
} from './quiz.types.js';

/** Devuelve un número en [0, 1), como Math.random. Se inyecta para poder testear. */
export type Random = () => number;

export interface QuizOptions {
  /** Preguntas por lección. */
  size?: number;
  /** Opciones por pregunta, contando la correcta. */
  optionCount?: number;
  random?: Random;
}

export const LESSON_SIZE = 10;
export const OPTION_COUNT = 4;

/**
 * Arma las preguntas de opción múltiple de una lección con los países dados
 * (normalmente los de un continente). Cada país aparece una sola vez, y los
 * dos tipos de pregunta salen en partes iguales y en orden al azar.
 */
export function buildQuizQuestions(
  countries: CountryDto[],
  {
    size = LESSON_SIZE,
    optionCount = OPTION_COUNT,
    random = Math.random,
  }: QuizOptions = {},
): QuizQuestionDto[] {
  if (countries.length < optionCount) {
    throw new Error(
      `Se necesitan al menos ${optionCount} países para armar preguntas; hay ${countries.length}.`,
    );
  }

  const targets = shuffle(countries, random).slice(0, size);
  const types = shuffle(
    targets.map<QuestionType>((_, i) =>
      i % 2 === 0 ? 'country-to-capital' : 'capital-to-country',
    ),
    random,
  );

  return targets.map((country, i) =>
    buildQuestion(country, types[i], countries, optionCount, random, i),
  );
}

function buildQuestion(
  country: CountryDto,
  type: QuestionType,
  pool: CountryDto[],
  optionCount: number,
  random: Random,
  index: number,
): QuizQuestionDto {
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
    country: {
      isoAlpha3: country.isoAlpha3,
      name: country.name,
      flagCode: country.flagCode,
    },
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

/** Fisher-Yates sobre una copia. */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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
