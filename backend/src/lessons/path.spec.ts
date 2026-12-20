import type { CountryDto } from '../countries/country.types.js';
import { buildPath, buildPathLessons, splitEvenly } from './path.js';

function country(iso: string, region: string, areaKm2: number): CountryDto {
  return {
    isoAlpha3: iso,
    isoAlpha2: iso.slice(0, 2),
    flagCode: iso.slice(0, 2).toLowerCase(),
    name: `País ${iso}`,
    officialName: `República de ${iso}`,
    continent: { code: 'test', name: 'Test' },
    region: { code: region, name: `Región ${region}` },
    capitals: [
      { name: `Capital ${iso}`, isPrimary: true, acceptedVariants: [] },
    ],
    latitude: 0,
    longitude: 0,
    areaKm2,
    mapShapeId: null,
  };
}

/** Región "norte" con 12 países y "sur" con 6. */
const countries = [
  ...Array.from({ length: 12 }, (_, i) =>
    country(`N${i + 10}`, 'norte', i + 1),
  ),
  ...Array.from({ length: 6 }, (_, i) => country(`S${i + 10}`, 'sur', 100 - i)),
];
const continent = { code: 'test', name: 'Test' };

describe('splitEvenly', () => {
  it.each([
    [6, 5, [3, 3]],
    [9, 5, [5, 4]],
    [16, 5, [4, 4, 4, 4]],
    [10, 10, [10]],
    [13, 10, [7, 6]],
  ])('%i elementos en grupos de hasta %i: %j', (n, max, sizes) => {
    const groups = splitEvenly(
      Array.from({ length: n }, (_, i) => i),
      max,
    );
    expect(groups.map((g) => g.length)).toEqual(sizes);
    expect(groups.flat()).toEqual(Array.from({ length: n }, (_, i) => i));
  });
});

describe('buildPathLessons', () => {
  const lessons = buildPathLessons(countries);

  it('cada región es una unidad: primero elegir y después escribir', () => {
    expect(lessons.map((l) => l.key)).toEqual([
      'norte-elegir-1',
      'norte-elegir-2',
      'norte-elegir-3',
      'norte-escribir-1',
      'norte-escribir-2',
      'sur-elegir-1',
      'sur-elegir-2',
      'sur-escribir-1',
    ]);
    expect(lessons[0].title).toBe('Elegir 1');
    expect(lessons[3].title).toBe('Escribir 1');
    expect(lessons[0].unit).toEqual({ code: 'norte', name: 'Región norte' });
  });

  it('reparte los países sin repetir y de mayor a menor superficie', () => {
    const choose = lessons.filter(
      (l) => l.unit.code === 'norte' && l.kind === 'elegir',
    );
    const isos = choose.flatMap((l) => l.countries.map((c) => c.isoAlpha3));
    expect(isos).toHaveLength(12);
    expect(new Set(isos).size).toBe(12);
    expect(isos[0]).toBe('N21'); // el más grande
    expect(choose.map((l) => l.countries.length)).toEqual([4, 4, 4]);
  });
});

describe('buildPath', () => {
  const lessons = buildPathLessons(countries);
  const statuses = (completed: Set<string> | null) =>
    buildPath(lessons, continent, completed)
      .units.flatMap((u) => u.lessons)
      .map((l) => l.status);

  it('sin avance, solo la primera está abierta', () => {
    expect(statuses(new Set())).toEqual([
      'current',
      ...Array.from({ length: 7 }, () => 'locked'),
    ]);
  });

  it('terminar una lección abre la siguiente, también en la unidad que sigue', () => {
    const done = new Set(lessons.slice(0, 5).map((l) => l.key));
    expect(statuses(done)).toEqual([
      ...Array.from({ length: 5 }, () => 'completed'),
      'current',
      'locked',
      'locked',
    ]);
    expect(buildPath(lessons, continent, done).completedCount).toBe(5);
  });

  it('sin sesión todas se pueden jugar', () => {
    expect(statuses(null)).toEqual([
      'current',
      ...Array.from({ length: 7 }, () => 'available'),
    ]);
  });

  it('agrupa las lecciones por unidad', () => {
    const path = buildPath(lessons, continent, null, 3);
    expect(path.units.map((u) => [u.code, u.lessons.length])).toEqual([
      ['norte', 5],
      ['sur', 3],
    ]);
    expect(path.lessonCount).toBe(8);
    expect(path.reviewsDue).toBe(3);
  });
});
