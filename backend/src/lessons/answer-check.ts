import { normalizeAnswer } from '../countries/answer-normalization.js';
import type { CapitalDto, CountryDto } from '../countries/country.types.js';

/**
 * correct: escrita bien (sin contar mayúsculas, tildes ni puntuación).
 * almost: con un error de tipeo; cuenta como acierto, con aviso.
 * wrong: no corresponde a ninguna capital del país.
 */
export type WriteVerdict = 'correct' | 'almost' | 'wrong';

export interface WriteCheck {
  verdict: WriteVerdict;
  /** Capital a la que corresponde lo escrito, o null si está mal. */
  matchedCapital: string | null;
}

/** Desde este largo (ya normalizado) se perdona un error de tipeo. */
export const MIN_LENGTH_FOR_TYPO = 4;

/**
 * Revisa la capital que escribió el jugador. Vale cualquier capital del país
 * y sus variantes aceptadas ("Kyiv" por "Kiev"), sin importar mayúsculas,
 * tildes, puntuación ni espacios ("buenosaires"). Un error de tipeo (una letra
 * de más, de menos, cambiada o dos letras invertidas) es "casi", salvo que lo
 * escrito sea la capital de otro país de `all`: "Praga" no es un error de
 * tipeo de "Praia".
 */
export function checkWrittenCapital(
  country: CountryDto,
  typed: string,
  all: CountryDto[],
): WriteCheck {
  const answer = compact(typed);
  if (answer === '') return { verdict: 'wrong', matchedCapital: null };

  const candidates = country.capitals.flatMap((capital) =>
    acceptedTexts(capital).map((text) => ({ capital: capital.name, text })),
  );
  const exact = candidates.find((c) => c.text === answer);
  if (exact) return { verdict: 'correct', matchedCapital: exact.capital };

  const near = candidates.find(
    (c) =>
      Math.min(c.text.length, answer.length) >= MIN_LENGTH_FOR_TYPO &&
      editDistance(c.text, answer, 1) <= 1,
  );
  const isAnotherCapital = () =>
    all.some((c) =>
      c.capitals.some((capital) => acceptedTexts(capital).includes(answer)),
    );
  if (near && !isAnotherCapital()) {
    return { verdict: 'almost', matchedCapital: near.capital };
  }

  return { verdict: 'wrong', matchedCapital: null };
}

/** Formas en que se puede escribir una capital, listas para comparar. */
function acceptedTexts(capital: CapitalDto): string[] {
  return [capital.name, ...capital.acceptedVariants].map(compact);
}

/** Normalizado y sin espacios: "Buenos Aires" y "buenosaires" quedan iguales. */
function compact(text: string): string {
  return normalizeAnswer(text).replaceAll(' ', '');
}

/**
 * Distancia de edición con transposiciones (Damerau-Levenshtein restringida).
 * Deja de calcular apenas supera `max` y devuelve `max + 1`.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prevPrev[j - 2] + 1);
      }
      row.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = row;
  }
  return Math.min(prev[b.length], max + 1);
}
