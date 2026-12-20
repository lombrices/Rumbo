import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants.js';

export interface CountryRow {
  iso_alpha3: string;
  iso_alpha2: string;
  name: string;
  official_name: string;
  continent_code: string;
  continent_name: string;
  region_code: string;
  region_name: string;
  continent_sort_order: number;
  region_sort_order: number;
  /** NUMERIC llega como string desde pg. */
  latitude: string;
  longitude: string;
  area_km2: string;
  map_shape_id: string | null;
  capitals: {
    name: string;
    is_primary: boolean;
    accepted_variants: string[];
  }[];
}

@Injectable()
export class CountriesRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /** Todos los países con sus capitales y el orden de su continente y región. */
  async findAll(): Promise<CountryRow[]> {
    const { rows } = await this.pool.query<CountryRow>(`
      SELECT c.iso_alpha3, c.iso_alpha2, c.name, c.official_name,
             ct.code AS continent_code, ct.name AS continent_name,
             r.code AS region_code, r.name AS region_name,
             ct.sort_order AS continent_sort_order, r.sort_order AS region_sort_order,
             c.latitude, c.longitude, c.area_km2, c.map_shape_id,
             cap.capitals
      FROM countries c
      JOIN regions r ON r.id = c.region_id
      JOIN continents ct ON ct.id = r.continent_id
      CROSS JOIN LATERAL (
        SELECT json_agg(json_build_object(
                 'name', k.name,
                 'is_primary', k.is_primary,
                 'accepted_variants', k.accepted_variants
               ) ORDER BY k.sort_order) AS capitals
        FROM capitals k
        WHERE k.country_id = c.id
      ) cap
    `);
    return rows;
  }
}
