/**
 * Genera src/database/seeds/countries.json a partir de mledoze/countries
 * (paquete world-countries), world-atlas y la curación manual.
 *
 * Uso: npm run data:build
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { normalizeAnswer } from '../src/countries/answer-normalization.js';
import type {
  CapitalSeed,
  CountriesDataset,
  CountrySeed,
} from '../src/countries/countries-dataset.types.js';
import {
  CONTINENTS,
  COUNTRIES,
  EXTRA_COUNTRIES,
  REGIONS,
} from './countries-curation.js';

interface SourceCountry {
  cca2: string;
  cca3: string;
  ccn3: string;
  unMember: boolean;
  capital: string[];
  latlng: [number, number];
  area: number;
  name: { common: string };
  translations: { spa: { common: string; official: string } };
}

interface AtlasTopology {
  objects: {
    countries: { geometries: { id?: string; properties: { name: string } }[] };
  };
}

const require = createRequire(import.meta.url);
const source = require('world-countries/countries.json') as SourceCountry[];
const atlas = JSON.parse(
  readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'),
) as AtlasTopology;

/** Kosovo no tiene código ISO oficial; se usa XKX, el habitual en organismos internacionales. */
const ALPHA3_OVERRIDES: Record<string, string> = { UNK: 'XKX' };

const atlasShapes = atlas.objects.countries.geometries;

function findShapeId(country: SourceCountry): string | null {
  const byCode = atlasShapes.find((g) => g.id === country.ccn3);
  if (byCode) return byCode.id!;
  // Algunas formas (Kosovo) no tienen código numérico y se identifican por nombre.
  const byName = atlasShapes.find(
    (g) => !g.id && g.properties.name === country.name.common,
  );
  return byName ? byName.properties.name : null;
}

function parseCapitals(spec: string, sourceCapitals: string[]): CapitalSeed[] {
  const capitals = spec.split(';').map((entry) => {
    const [name, variants = ''] = entry.split('|');
    return {
      name: name.trim(),
      variants: variants
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
    };
  });
  // Los nombres de la fuente (en inglés) se aceptan como variante de la capital que coincida
  // o, si ninguna coincide, de la principal.
  for (const sourceName of sourceCapitals) {
    const normalized = normalizeAnswer(sourceName);
    const known = capitals.some((c) =>
      [c.name, ...c.variants].some((v) => normalizeAnswer(v) === normalized),
    );
    if (!known) capitals[0].variants.push(sourceName);
  }
  // Quita variantes que, normalizadas, repiten el nombre u otra variante.
  for (const capital of capitals) {
    const seen = new Set([normalizeAnswer(capital.name)]);
    capital.variants = capital.variants.filter((v) => {
      const n = normalizeAnswer(v);
      if (seen.has(n)) return false;
      seen.add(n);
      return true;
    });
  }
  return capitals;
}

const selected = source.filter(
  (c) => c.unMember || EXTRA_COUNTRIES.includes(c.cca3),
);

const missing = selected.filter((c) => !COUNTRIES[c.cca3]).map((c) => c.cca3);
const unknown = Object.keys(COUNTRIES).filter(
  (code) => !selected.some((c) => c.cca3 === code),
);
if (missing.length || unknown.length) {
  throw new Error(
    `Curación desalineada. Sin curar: [${missing.join(', ')}]. Sobrantes: [${unknown.join(', ')}]`,
  );
}

const countries: CountrySeed[] = selected
  .map((c) => {
    const curation = COUNTRIES[c.cca3];
    return {
      isoAlpha3: ALPHA3_OVERRIDES[c.cca3] ?? c.cca3,
      isoAlpha2: c.cca2,
      isoNumeric: c.ccn3 || null,
      name: curation.name ?? c.translations.spa.common,
      officialName: curation.officialName ?? c.translations.spa.official,
      regionCode: curation.region,
      capitals: parseCapitals(curation.capitals, c.capital),
      latitude: c.latlng[0],
      longitude: c.latlng[1],
      areaKm2: c.area,
      mapShapeId: findShapeId(c),
    };
  })
  .sort((a, b) => a.isoAlpha3.localeCompare(b.isoAlpha3));

const dataset: CountriesDataset = {
  attribution: [
    'Países, códigos, nombres en español, coordenadas y área: mledoze/countries (https://github.com/mledoze/countries), ODbL 1.0.',
    'Formas del mapa: world-atlas (https://github.com/topojson/world-atlas), ISC, con datos de Natural Earth (dominio público).',
    'Banderas: flag-icons (https://github.com/lipis/flag-icons), MIT.',
    'Capitales en español, variantes y regiones: curación propia de Rumbo, publicada bajo ODbL 1.0 como base derivada.',
  ],
  continents: CONTINENTS.map((c, i) => ({ ...c, sortOrder: i + 1 })),
  regions: REGIONS.map((r, i) => ({
    code: r.code,
    continentCode: r.continent,
    name: r.name,
    sortOrder: i + 1,
  })),
  countries,
};

const outFile = join(
  import.meta.dirname,
  '../src/database/seeds/countries.json',
);
writeFileSync(outFile, JSON.stringify(dataset, null, 2) + '\n');
console.log(`${countries.length} países escritos en ${outFile}`);
