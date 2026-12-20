import type { Random } from '../common/random.js';
import type { CountryDto } from '../countries/country.types.js';
import {
  applyAnswer,
  MAX_LEVEL,
  type MasteryState,
  REVIEW_INTERVALS_MS,
  selectLessonTargets,
} from './mastery-rules.js';

const now = new Date('2026-12-20T12:00:00Z');
const minutes = (m: number) => new Date(now.getTime() + m * 60_000);

function seeded(seed: number): Random {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const country = (iso: string) => ({ isoAlpha3: iso }) as CountryDto;
const pool = Array.from({ length: 30 }, (_, i) =>
  country(`C${String(i).padStart(2, '0')}`),
);

describe('applyAnswer', () => {
  it('un país nuevo acertado queda en nivel 1, para repasar en 10 minutos', () => {
    expect(applyAnswer(undefined, true, now)).toEqual({
      level: 1,
      dueAt: minutes(10),
    });
  });

  it('acertar sube un nivel y aleja el repaso según el nivel', () => {
    const next = applyAnswer({ level: 2, dueAt: now }, true, now);
    expect(next.level).toBe(3);
    expect(next.dueAt.getTime() - now.getTime()).toBe(REVIEW_INTERVALS_MS[3]);
  });

  it('no pasa del nivel máximo', () => {
    expect(applyAnswer({ level: MAX_LEVEL, dueAt: now }, true, now).level).toBe(
      MAX_LEVEL,
    );
  });

  it('fallar baja dos niveles y deja el país para repasar ya', () => {
    expect(applyAnswer({ level: 4, dueAt: minutes(999) }, false, now)).toEqual({
      level: 2,
      dueAt: now,
    });
    expect(applyAnswer({ level: 1, dueAt: now }, false, now).level).toBe(0);
    expect(applyAnswer(undefined, false, now)).toEqual({
      level: 0,
      dueAt: now,
    });
  });
});

describe('selectLessonTargets', () => {
  const select = (mastery: Map<string, MasteryState>, seed = 1) =>
    selectLessonTargets(pool, mastery, { size: 10, now, random: seeded(seed) });
  const isos = (targets: ReturnType<typeof select>) =>
    targets.map((t) => t.country.isoAlpha3);

  it('sin progreso, elige 10 países distintos y todos nuevos', () => {
    const targets = select(new Map());
    expect(targets).toHaveLength(10);
    expect(new Set(isos(targets)).size).toBe(10);
    expect(targets.every((t) => !t.isReview)).toBe(true);
  });

  it('si el grupo tiene menos países que la lección, pregunta por todos', () => {
    const targets = selectLessonTargets(pool.slice(0, 6), new Map(), {
      size: 10,
      now,
      random: seeded(2),
    });
    expect(targets).toHaveLength(6);
  });

  it('incluye siempre los países fallados', () => {
    const mastery = new Map([
      ['C03', { level: 0, dueAt: now }],
      ['C17', { level: 0, dueAt: minutes(-60) }],
    ]);
    for (let seed = 1; seed <= 20; seed++) {
      const targets = select(mastery, seed);
      expect(isos(targets)).toEqual(expect.arrayContaining(['C03', 'C17']));
      expect(targets.filter((t) => t.isReview)).toHaveLength(2);
    }
  });

  it('deja fuera lo que todavía no toca repasar mientras haya países nuevos', () => {
    const mastery = new Map(
      pool
        .slice(0, 10)
        .map((c) => [c.isoAlpha3, { level: 3, dueAt: minutes(60) }]),
    );
    for (let seed = 1; seed <= 20; seed++) {
      const targets = select(mastery, seed);
      expect(targets.every((t) => !mastery.has(t.country.isoAlpha3))).toBe(
        true,
      );
    }
  });

  it('limita los repasos a 6 y prioriza el nivel más bajo', () => {
    const mastery = new Map(
      pool
        .slice(0, 12)
        .map((c, i) => [
          c.isoAlpha3,
          { level: i < 6 ? 0 : 3, dueAt: minutes(-1) },
        ]),
    );
    const targets = select(mastery);
    const reviews = targets
      .filter((t) => t.isReview)
      .map((t) => t.country.isoAlpha3);

    expect(reviews).toHaveLength(6);
    expect(reviews.sort()).toEqual(['C00', 'C01', 'C02', 'C03', 'C04', 'C05']);
    expect(targets.filter((t) => !t.isReview)).toHaveLength(4);
  });

  it('sin países nuevos, completa con los que tocan antes', () => {
    const mastery = new Map(
      pool.map((c, i) => [c.isoAlpha3, { level: 5, dueAt: minutes(100 + i) }]),
    );
    const targets = select(mastery);
    expect(isos(targets).sort()).toEqual(
      pool.slice(0, 10).map((c) => c.isoAlpha3),
    );
    expect(targets.every((t) => t.isReview)).toBe(true);
  });
});
