import { Injectable } from '@nestjs/common';
import {
  CountriesRepository,
  type CountryRow,
} from './countries.repository.js';
import type { CountryDto } from './country.types.js';

@Injectable()
export class CountriesService {
  constructor(private readonly repository: CountriesRepository) {}

  async findAll(): Promise<CountryDto[]> {
    const rows = await this.repository.findAll();
    return rows.map(toCountryDto);
  }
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
