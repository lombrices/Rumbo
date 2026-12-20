import type { CountryDto } from '../countries/country.types.js';
import type {
  PathDto,
  PathLessonKind,
  PathLessonStatus,
  PathUnitDto,
} from './lesson.types.js';

/** Países por lección de "elegir": cada uno sale dos veces (hasta 10 preguntas). */
export const CHOOSE_GROUP_SIZE = 5;
/** Países por lección de "escribir": una pregunta cada uno. */
export const WRITE_GROUP_SIZE = 10;

/** Una lección del camino con sus países, en el orden en que se juega. */
export interface PathLesson {
  key: string;
  kind: PathLessonKind;
  title: string;
  unit: { code: string; name: string };
  countries: CountryDto[];
}

/**
 * Lecciones del camino de un continente, en orden. Cada región es una unidad
 * (en el orden de `countries`, que viene por continente y región). Dentro de
 * cada unidad van primero las lecciones de elegir y después las de escribir;
 * los países van de mayor a menor superficie, para empezar por los más conocidos.
 */
export function buildPathLessons(countries: CountryDto[]): PathLesson[] {
  const units = new Map<string, CountryDto[]>();
  for (const country of countries) {
    const list = units.get(country.region.code) ?? [];
    list.push(country);
    units.set(country.region.code, list);
  }
  return [...units.values()].flatMap((unitCountries) => {
    const { region } = unitCountries[0];
    const ordered = [...unitCountries].sort((a, b) => b.areaKm2 - a.areaKm2);
    const lessons = (kind: PathLessonKind, size: number) =>
      splitEvenly(ordered, size).map((group, i) => ({
        key: `${region.code}-${kind}-${i + 1}`,
        kind,
        title: `${kind === 'elegir' ? 'Elegir' : 'Escribir'} ${i + 1}`,
        unit: region,
        countries: group,
      }));
    return [
      ...lessons('elegir', CHOOSE_GROUP_SIZE),
      ...lessons('escribir', WRITE_GROUP_SIZE),
    ];
  });
}

/**
 * Camino con el estado de cada lección. Con `completed` (jugador con sesión),
 * las lecciones se abren en orden: cada una pide terminar la anterior. Sin
 * sesión (`null`) todas quedan abiertas, porque el avance no se guarda.
 */
export function buildPath(
  lessons: PathLesson[],
  continent: { code: string; name: string },
  completed: ReadonlySet<string> | null,
  reviewsDue = 0,
): PathDto {
  let previousDone = true;
  let currentFound = false;
  const units: PathUnitDto[] = [];
  for (const lesson of lessons) {
    let status: PathLessonStatus;
    if (completed?.has(lesson.key)) {
      status = 'completed';
    } else if (!currentFound && (completed === null || previousDone)) {
      status = 'current';
      currentFound = true;
    } else {
      status = completed === null ? 'available' : 'locked';
    }
    previousDone = status === 'completed';

    let unit = units.at(-1);
    if (unit?.code !== lesson.unit.code) {
      unit = { ...lesson.unit, lessons: [] };
      units.push(unit);
    }
    unit.lessons.push({
      key: lesson.key,
      kind: lesson.kind,
      title: lesson.title,
      status,
      countries: lesson.countries.map((c) => ({
        isoAlpha3: c.isoAlpha3,
        name: c.name,
        flagCode: c.flagCode,
      })),
    });
  }
  return {
    continent,
    units,
    completedCount: completed
      ? lessons.filter((l) => completed.has(l.key)).length
      : 0,
    lessonCount: lessons.length,
    reviewsDue,
  };
}

/** Parte `items` en la menor cantidad de grupos de hasta `max`, de tamaños parejos. */
export function splitEvenly<T>(items: readonly T[], max: number): T[][] {
  const groups = Math.ceil(items.length / max);
  const result: T[][] = [];
  let start = 0;
  for (let i = 0; i < groups; i++) {
    const size = Math.ceil((items.length - start) / (groups - i));
    result.push(items.slice(start, start + size));
    start += size;
  }
  return result;
}
