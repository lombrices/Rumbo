import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ClientBase } from 'pg';
import type { CountriesDataset } from '../../countries/countries-dataset.types.js';

export function loadCountriesDataset(): CountriesDataset {
  return JSON.parse(
    readFileSync(join(import.meta.dirname, 'countries.json'), 'utf8'),
  ) as CountriesDataset;
}

/**
 * Carga continentes, regiones, países y capitales. Es idempotente: actualiza
 * lo existente por código y reemplaza las capitales de cada país.
 */
export async function seedCountries(
  client: ClientBase,
  dataset: CountriesDataset = loadCountriesDataset(),
): Promise<void> {
  await client.query('BEGIN');
  try {
    for (const c of dataset.continents) {
      await client.query(
        `INSERT INTO continents (code, name, sort_order) VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order`,
        [c.code, c.name, c.sortOrder],
      );
    }
    for (const r of dataset.regions) {
      await client.query(
        `INSERT INTO regions (continent_id, code, name, sort_order)
         SELECT id, $2, $3, $4 FROM continents WHERE code = $1
         ON CONFLICT (code) DO UPDATE SET continent_id = EXCLUDED.continent_id,
           name = EXCLUDED.name, sort_order = EXCLUDED.sort_order`,
        [r.continentCode, r.code, r.name, r.sortOrder],
      );
    }
    for (const c of dataset.countries) {
      const { rows } = await client.query<{ id: number }>(
        `INSERT INTO countries (region_id, iso_alpha3, iso_alpha2, iso_numeric, name, official_name,
           latitude, longitude, area_km2, map_shape_id)
         SELECT id, $2, $3, $4, $5, $6, $7, $8, $9, $10 FROM regions WHERE code = $1
         ON CONFLICT (iso_alpha3) DO UPDATE SET region_id = EXCLUDED.region_id,
           iso_alpha2 = EXCLUDED.iso_alpha2, iso_numeric = EXCLUDED.iso_numeric,
           name = EXCLUDED.name, official_name = EXCLUDED.official_name,
           latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude,
           area_km2 = EXCLUDED.area_km2, map_shape_id = EXCLUDED.map_shape_id
         RETURNING id`,
        [
          c.regionCode,
          c.isoAlpha3,
          c.isoAlpha2,
          c.isoNumeric,
          c.name,
          c.officialName,
          c.latitude,
          c.longitude,
          c.areaKm2,
          c.mapShapeId,
        ],
      );
      if (rows.length === 0) {
        throw new Error(
          `Región desconocida "${c.regionCode}" en ${c.isoAlpha3}`,
        );
      }
      const countryId = rows[0].id;
      await client.query('DELETE FROM capitals WHERE country_id = $1', [
        countryId,
      ]);
      await client.query(
        `INSERT INTO capitals (country_id, name, is_primary, sort_order, accepted_variants)
         SELECT $1, cap.value ->> 'name', cap.ord = 1, cap.ord,
                ARRAY(SELECT jsonb_array_elements_text(cap.value -> 'variants'))
         FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS cap(value, ord)`,
        [countryId, JSON.stringify(c.capitals)],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
