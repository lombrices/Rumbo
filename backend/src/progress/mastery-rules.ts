import type { CountryDto } from '../countries/country.types.js';
import { shuffle, type Random } from '../common/random.js';

/** Nivel de dominio de un par país-capital: 0 (no lo sabe) a 5 (lo domina). */
export const MAX_LEVEL = 5;

/** Cuánto se espera para repasar un país según su nivel (índice = nivel). */
export const REVIEW_INTERVALS_MS: readonly number[] = [
  0,
  10 * 60 * 1000, // 10 minutos
  1 * 24 * 60 * 60 * 1000, // 1 día
  3 * 24 * 60 * 60 * 1000, // 3 días
  7 * 24 * 60 * 60 * 1000, // 7 días
  21 * 24 * 60 * 60 * 1000, // 21 días
];

/** Un fallo baja esta cantidad de niveles. */
export const LEVELS_LOST_ON_MISS = 2;

/** Máximo de repasos por lección; el resto son países nuevos. */
export const MAX_REVIEWS_PER_LESSON = 6;

export interface MasteryState {
  level: number;
  dueAt: Date;
}

/** Ya toca repasar el país. */
export function isDue(state: MasteryState, now: Date): boolean {
  return state.dueAt.getTime() <= now.getTime();
}

/**
 * Nuevo estado de un país tras responderlo (solo el primer intento de la
 * lección cuenta). Acertar sube un nivel; fallar baja dos y deja el país para
 * repasar de inmediato.
 */
export function applyAnswer(
  previous: MasteryState | undefined,
  correct: boolean,
  now: Date,
): MasteryState {
  const level = previous?.level ?? 0;
  if (!correct) {
    return { level: Math.max(0, level - LEVELS_LOST_ON_MISS), dueAt: now };
  }
  const next = Math.min(MAX_LEVEL, level + 1);
  return {
    level: next,
    dueAt: new Date(now.getTime() + REVIEW_INTERVALS_MS[next]),
  };
}

export interface LessonTarget {
  country: CountryDto;
  /** El jugador ya vio este país antes: es un repaso. */
  isReview: boolean;
}

export interface SelectOptions {
  size: number;
  maxReviews?: number;
  now: Date;
  random?: Random;
}

/**
 * Elige los países de una lección según el dominio del jugador:
 * 1. Repasos pendientes, primero los de nivel más bajo (lo fallado) y los más
 *    atrasados, hasta `maxReviews`.
 * 2. Países nuevos, para seguir avanzando.
 * 3. Si no alcanza: más repasos pendientes y, al final, los que todavía no
 *    tocan, empezando por los que tocan antes.
 * Lo que el jugador domina aparece cada vez menos porque su repaso se aleja.
 */
export function selectLessonTargets(
  countries: CountryDto[],
  mastery: ReadonlyMap<string, MasteryState>,
  {
    size,
    maxReviews = MAX_REVIEWS_PER_LESSON,
    now,
    random = Math.random,
  }: SelectOptions,
): LessonTarget[] {
  // Se baraja antes de ordenar para que los empates salgan al azar.
  const pool = shuffle(countries, random);
  const seen = pool.filter((c) => mastery.has(c.isoAlpha3));
  const state = (c: CountryDto) => mastery.get(c.isoAlpha3)!;
  const isCountryDue = (c: CountryDto) => isDue(state(c), now);

  const due = seen
    .filter(isCountryDue)
    .sort(
      (a, b) =>
        state(a).level - state(b).level ||
        state(a).dueAt.getTime() - state(b).dueAt.getTime(),
    );
  const notDue = seen
    .filter((c) => !isCountryDue(c))
    .sort((a, b) => state(a).dueAt.getTime() - state(b).dueAt.getTime());
  const fresh = pool.filter((c) => !mastery.has(c.isoAlpha3));

  const reviews = due.slice(0, maxReviews);
  const news = fresh.slice(0, size - reviews.length);
  const filler = [...due.slice(maxReviews), ...notDue].slice(
    0,
    size - reviews.length - news.length,
  );

  return shuffle(
    [
      ...[...reviews, ...filler].map((country) => ({
        country,
        isReview: true,
      })),
      ...news.map((country) => ({ country, isReview: false })),
    ],
    random,
  );
}
