import type { CountryDto } from '../countries/country.types.js';
import { shuffle, type Random } from '../common/random.js';
import {
  buildPathQuestions,
  buildQuizQuestions,
  LESSON_SIZE,
  primaryCapital,
  type QuizOptions,
} from './question-engine.js';

/** Generador con semilla (mulberry32) para que los tests sean reproducibles. */
function seeded(seed: number): Random {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function country(
  iso: string,
  region: string,
  capitals: string[] = [`Capital ${iso}`],
): CountryDto {
  return {
    isoAlpha3: iso,
    isoAlpha2: iso.slice(0, 2),
    flagCode: iso.slice(0, 2).toLowerCase(),
    name: `País ${iso}`,
    officialName: `República de ${iso}`,
    continent: { code: 'test', name: 'Test' },
    region: { code: region, name: region },
    capitals: capitals.map((name, i) => ({
      name,
      isPrimary: i === 0,
      acceptedVariants: [],
    })),
    latitude: 0,
    longitude: 0,
    areaKm2: 1,
    mapShapeId: null,
  };
}

/** 12 países en la región "a" y 12 en la "b". */
const continent: CountryDto[] = [
  ...Array.from({ length: 12 }, (_, i) =>
    country(`A${String(i).padStart(2, '0')}`, 'a'),
  ),
  ...Array.from({ length: 12 }, (_, i) =>
    country(`B${String(i).padStart(2, '0')}`, 'b'),
  ),
];

/** Lección con países al azar del grupo, todos nuevos. */
function quiz(
  pool: CountryDto[],
  { size = LESSON_SIZE, ...options }: QuizOptions & { size?: number } = {},
) {
  const random = options.random ?? Math.random;
  const targets = shuffle(pool, random)
    .slice(0, size)
    .map((country) => ({ country, isReview: false }));
  return buildQuizQuestions(targets, pool, { ...options, random });
}

describe('buildQuizQuestions', () => {
  it('arma 10 preguntas con países distintos, mitad de cada tipo', () => {
    const questions = quiz(continent, { random: seeded(1) });

    expect(questions).toHaveLength(10);
    expect(new Set(questions.map((q) => q.country.isoAlpha3)).size).toBe(10);
    expect(new Set(questions.map((q) => q.id)).size).toBe(10);
    const types = questions.map((q) => q.type);
    expect(types.filter((t) => t === 'country-to-capital')).toHaveLength(5);
    expect(types.filter((t) => t === 'capital-to-country')).toHaveLength(5);
  });

  it('cada pregunta tiene 4 opciones distintas y una sola correcta', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const q of quiz(continent, { random: seeded(seed) })) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
        expect(new Set(q.options.map((o) => o.label)).size).toBe(4);
        expect(q.correctOptionId).toBe(q.country.isoAlpha3);
        expect(
          q.options.filter((o) => o.id === q.correctOptionId),
        ).toHaveLength(1);
      }
    }
  });

  it('en "país → capital" las opciones son capitales, sin bandera', () => {
    const q = quiz(continent, { random: seeded(2) }).find(
      (q) => q.type === 'country-to-capital',
    )!;
    const correct = q.options.find((o) => o.id === q.correctOptionId)!;

    expect(correct.label).toBe(q.capital);
    expect(q.options.every((o) => o.label.startsWith('Capital '))).toBe(true);
    expect(q.options.every((o) => o.flagCode === null)).toBe(true);
  });

  it('en "capital → país" las opciones son países con su bandera', () => {
    const q = quiz(continent, { random: seeded(3) }).find(
      (q) => q.type === 'capital-to-country',
    )!;
    const correct = q.options.find((o) => o.id === q.correctOptionId)!;

    expect(correct).toEqual({
      id: q.country.isoAlpha3,
      label: q.country.name,
      flagCode: q.country.flagCode,
    });
    expect(q.options.every((o) => o.flagCode !== null)).toBe(true);
  });

  it('las opciones incorrectas salen de la misma región cuando alcanzan', () => {
    for (const q of quiz(continent, { random: seeded(4) })) {
      const region = q.country.isoAlpha3[0];
      expect(q.options.every((o) => o.id[0] === region)).toBe(true);
    }
  });

  it('completa con otras regiones si la del país tiene pocos países', () => {
    const pool = [country('SOL', 'sola'), ...continent.slice(0, 5)];
    const questions = quiz(pool, { random: seeded(5) });
    const q = questions.find((q) => q.country.isoAlpha3 === 'SOL')!;

    expect(q.options).toHaveLength(4);
  });

  it('usa la capital principal en países con varias', () => {
    const bolivia = country('BOL', 'a', ['Sucre', 'La Paz']);
    const questions = quiz([bolivia, ...continent.slice(0, 3)], {
      size: 4,
      random: seeded(6),
    });
    const q = questions.find((q) => q.country.isoAlpha3 === 'BOL')!;

    expect(q.capital).toBe('Sucre');
    expect(
      questions.flatMap((q) => q.options.map((o) => o.label)),
    ).not.toContain('La Paz');
  });

  it('descarta opciones que se ven igual que otra', () => {
    const pool = [
      country('AAA', 'a', ['Santiago']),
      country('BBB', 'a', ['Santiago']),
      country('CCC', 'a', ['santiago']),
      ...continent.slice(0, 5),
    ];
    for (let seed = 1; seed <= 10; seed++) {
      for (const q of quiz(pool, { random: seeded(seed) })) {
        const labels = q.options.map((o) => o.label.toLowerCase());
        expect(new Set(labels).size).toBe(4);
      }
    }
  });

  it('marca los repasos según el país elegido', () => {
    const [a, b] = continent;
    const questions = buildQuizQuestions(
      [
        { country: a, isReview: true },
        { country: b, isReview: false },
      ],
      continent,
      { random: seeded(7) },
    );
    expect(questions.map((q) => [q.country.isoAlpha3, q.isReview])).toEqual([
      [a.isoAlpha3, true],
      [b.isoAlpha3, false],
    ]);
  });

  it('falla si no hay países suficientes para 4 opciones', () => {
    expect(() => quiz(continent.slice(0, 3))).toThrow(/al menos 4 países/);
  });
});

describe('buildPathQuestions', () => {
  const group = continent.slice(0, 5);

  it('elegir: cada país en las dos direcciones, primero país → capital', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const questions = buildPathQuestions('elegir', group, continent, {
        random: seeded(seed),
      });
      expect(questions).toHaveLength(10);
      expect(
        questions.slice(0, 5).every((q) => q.type === 'country-to-capital'),
      ).toBe(true);
      expect(
        questions.slice(5).every((q) => q.type === 'capital-to-country'),
      ).toBe(true);
      for (const half of [questions.slice(0, 5), questions.slice(5)]) {
        expect(new Set(half.map((q) => q.country.isoAlpha3)).size).toBe(5);
      }
      // El mismo país no sale dos veces seguidas.
      expect(questions[4].country.isoAlpha3).not.toBe(
        questions[5].country.isoAlpha3,
      );
      expect(new Set(questions.map((q) => q.id)).size).toBe(10);
    }
  });

  it('escribir: una pregunta por país, sin opciones', () => {
    const questions = buildPathQuestions('escribir', group, continent, {
      random: seeded(9),
    });
    expect(questions).toHaveLength(5);
    expect(questions.every((q) => q.type === 'write-capital')).toBe(true);
    expect(questions.every((q) => !('options' in q))).toBe(true);
    expect(new Set(questions.map((q) => q.country.isoAlpha3))).toEqual(
      new Set(group.map((c) => c.isoAlpha3)),
    );
  });
});

describe('primaryCapital', () => {
  it('usa la marcada como principal aunque no sea la primera', () => {
    const c = country('ZAF', 'a', ['Ciudad del Cabo', 'Pretoria']);
    c.capitals[0].isPrimary = false;
    c.capitals[1].isPrimary = true;
    expect(primaryCapital(c)).toBe('Pretoria');
  });
});

describe('shuffle', () => {
  it('no modifica el original y conserva los elementos', () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items, seeded(8));
    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort((a, b) => a - b)).toEqual(items);
  });
});
