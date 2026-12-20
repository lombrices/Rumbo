import { CountriesService } from './countries.service.js';
import type {
  CountriesRepository,
  CountryRow,
} from './countries.repository.js';

const bolivia: CountryRow = {
  iso_alpha3: 'BOL',
  iso_alpha2: 'BO',
  name: 'Bolivia',
  official_name: 'Estado Plurinacional de Bolivia',
  continent_code: 'america',
  continent_name: 'América',
  region_code: 'sudamerica',
  region_name: 'Sudamérica',
  latitude: '-17.00000',
  longitude: '-65.00000',
  area_km2: '1098581.00',
  map_shape_id: '068',
  capitals: [
    { name: 'Sucre', is_primary: true, accepted_variants: [] },
    { name: 'La Paz', is_primary: false, accepted_variants: [] },
  ],
};

describe('CountriesService', () => {
  it('convierte las filas en DTO con números y código de bandera', async () => {
    const repository = { findAll: vi.fn().mockResolvedValue([bolivia]) };
    const service = new CountriesService(
      repository as unknown as CountriesRepository,
    );

    const [country] = await service.findAll();

    expect(country).toEqual({
      isoAlpha3: 'BOL',
      isoAlpha2: 'BO',
      flagCode: 'bo',
      name: 'Bolivia',
      officialName: 'Estado Plurinacional de Bolivia',
      continent: { code: 'america', name: 'América' },
      region: { code: 'sudamerica', name: 'Sudamérica' },
      capitals: [
        { name: 'Sucre', isPrimary: true, acceptedVariants: [] },
        { name: 'La Paz', isPrimary: false, acceptedVariants: [] },
      ],
      latitude: -17,
      longitude: -65,
      areaKm2: 1098581,
      mapShapeId: '068',
    });
  });
});
