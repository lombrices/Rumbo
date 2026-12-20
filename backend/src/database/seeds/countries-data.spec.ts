import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { normalizeAnswer } from '../../countries/answer-normalization.js';
import { loadCountriesDataset } from './seed-countries.js';

const require = createRequire(import.meta.url);
const dataset = loadCountriesDataset();
const { countries, regions, continents } = dataset;

describe('countries.json', () => {
  it('tiene exactamente los 197 países del MVP', () => {
    expect(countries).toHaveLength(197);
    for (const code of ['VAT', 'PSE', 'XKX', 'TWN']) {
      expect(countries.map((c) => c.isoAlpha3)).toContain(code);
    }
  });

  it('excluye territorios dependientes y estados casi no reconocidos', () => {
    const codes = countries.map((c) => c.isoAlpha3);
    for (const code of ['GRL', 'PRI', 'ESH', 'HKG']) {
      expect(codes).not.toContain(code);
    }
  });

  it('no repite códigos ni nombres', () => {
    for (const key of ['isoAlpha3', 'isoAlpha2', 'name'] as const) {
      expect(new Set(countries.map((c) => c[key])).size).toBe(197);
    }
    const numeric = countries.map((c) => c.isoNumeric).filter(Boolean);
    expect(new Set(numeric).size).toBe(numeric.length);
  });

  it('ubica cada país en una región existente y cada región en un continente existente', () => {
    const regionCodes = new Set(regions.map((r) => r.code));
    const continentCodes = new Set(continents.map((c) => c.code));
    for (const c of countries) expect(regionCodes).toContain(c.regionCode);
    for (const r of regions) expect(continentCodes).toContain(r.continentCode);
    // Ninguna región queda vacía.
    for (const r of regions) {
      expect(countries.some((c) => c.regionCode === r.code)).toBe(true);
    }
  });

  it('da al menos una capital a cada país, sin variantes repetidas', () => {
    for (const c of countries) {
      expect(c.capitals.length).toBeGreaterThan(0);
      const all = c.capitals
        .flatMap((k) => [k.name, ...k.variants])
        .map(normalizeAnswer);
      expect(new Set(all).size, c.isoAlpha3).toBe(all.length);
      expect(all.every(Boolean), c.isoAlpha3).toBe(true);
    }
  });

  it('acepta todas las capitales en los países con más de una', () => {
    const capitals = (code: string) =>
      countries.find((c) => c.isoAlpha3 === code)!.capitals.map((k) => k.name);
    expect(capitals('BOL')).toEqual(['Sucre', 'La Paz']);
    expect(capitals('ZAF')).toEqual([
      'Pretoria',
      'Ciudad del Cabo',
      'Bloemfontein',
    ]);
  });

  it('tiene la capital en español y la variante en inglés', () => {
    const ukraine = countries.find((c) => c.isoAlpha3 === 'UKR')!;
    expect(ukraine.capitals[0].name).toBe('Kiev');
    expect(ukraine.capitals[0].variants).toContain('Kyiv');
  });

  it('tiene bandera en flag-icons para cada país', () => {
    const flagsDir = join(
      dirname(require.resolve('flag-icons/package.json')),
      'flags/4x3',
    );
    for (const c of countries) {
      expect(
        existsSync(join(flagsDir, `${c.isoAlpha2.toLowerCase()}.svg`)),
        c.isoAlpha2,
      ).toBe(true);
    }
  });

  it('enlaza cada país con su forma en world-atlas 1:50m (salvo Tuvalu, que irá como punto)', () => {
    const atlas = JSON.parse(
      readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'),
    ) as {
      objects: {
        countries: {
          geometries: { id?: string; properties: { name: string } }[];
        };
      };
    };
    const shapeKeys = new Set(
      atlas.objects.countries.geometries.map((g) => g.id ?? g.properties.name),
    );
    const withoutShape = countries
      .filter((c) => !c.mapShapeId)
      .map((c) => c.isoAlpha3);
    expect(withoutShape).toEqual(['TUV']);
    for (const c of countries) {
      if (c.mapShapeId) expect(shapeKeys, c.isoAlpha3).toContain(c.mapShapeId);
    }
  });
});
