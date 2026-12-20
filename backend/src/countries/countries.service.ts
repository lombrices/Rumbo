import { Injectable } from '@nestjs/common';
import {
  CountriesRepository,
  type CountryRow,
} from './countries.repository.js';
import type { ContinentDto, CountryDto } from './country.types.js';

const spanishCollator = new Intl.Collator('es');

@Injectable()
export class CountriesService {
  constructor(private readonly repository: CountriesRepository) {}

  /**
   * Países ordenados por continente, región y nombre en español.
   * Con `continentCode`, solo los de ese continente.
   */
  async findAll(continentCode?: string): Promise<CountryDto[]> {
    const rows = await this.repository.findAll({ continentCode });
    // El orden alfabético se hace aquí con reglas del español (Á junto a A)
    // para no depender de la colación con que se instaló PostgreSQL.
    return [...rows].sort(compareRows).map(toCountryDto);
  }

  /** Un país por su código ISO alpha-3, o null si no existe. */
  async findOne(isoAlpha3: string): Promise<CountryDto | null> {
    const [row] = await this.repository.findAll({ isoAlpha3 });
    return row ? toCountryDto(row) : null;
  }

  /** Continentes en su orden de juego. */
  async findContinents(): Promise<ContinentDto[]> {
    const rows = await this.repository.findContinents();
    return rows.map((row) => ({
      code: row.code,
      name: row.name,
      countryCount: Number(row.country_count),
    }));
  }
}

function compareRows(a: CountryRow, b: CountryRow): number {
  return (
    a.continent_sort_order - b.continent_sort_order ||
    a.region_sort_order - b.region_sort_order ||
    spanishCollator.compare(a.name, b.name)
  );
}

function toCountryDto(row: CountryRow): CountryDto {
  return {
    isoAlpha3: row.iso_alpha3,
    isoAlpha2: row.iso_alpha2,
    flagCode: row.iso_alpha2.toLowerCase(),
    name: row.name,
    officialName: row.official_name,
    continent: { code: row.continent_code, name: row.continent_name },
    region: { code: row.region_code, name: row.region_name },
    capitals: (row.capitals ?? []).map((c) => ({
      name: c.name,
      isPrimary: c.is_primary,
      acceptedVariants: c.accepted_variants,
    })),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    areaKm2: Number(row.area_km2),
    mapShapeId: row.map_shape_id,
  };
}
