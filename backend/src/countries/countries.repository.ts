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

export interface ContinentRow {
  code: string;
  name: string;
  /** COUNT llega como string desde pg. */
  country_count: string;
}

@Injectable()
export class CountriesRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /**
   * Países con sus capitales y el orden de su continente y región.
   * Con `continentCode`, solo los de ese continente; con `isoAlpha3`, solo ese país.
   */
  async findAll(
    filter: { continentCode?: string; isoAlpha3?: string } = {},
  ): Promise<CountryRow[]> {
    const { rows } = await this.pool.query<CountryRow>(
      `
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
      WHERE ($1::text IS NULL OR ct.code = $1)
        AND ($2::text IS NULL OR c.iso_alpha3 = $2)
    `,
      [filter.continentCode ?? null, filter.isoAlpha3 ?? null],
    );
    return rows;
  }

  /** Continentes en su orden de juego, con cuántos países tiene cada uno. */
  async findContinents(): Promise<ContinentRow[]> {
    const { rows } = await this.pool.query<ContinentRow>(`
      SELECT ct.code, ct.name, COUNT(c.id) AS country_count
      FROM continents ct
      LEFT JOIN regions r ON r.continent_id = ct.id
      LEFT JOIN countries c ON c.region_id = r.id
      GROUP BY ct.id
      ORDER BY ct.sort_order
    `);
    return rows;
  }
}
