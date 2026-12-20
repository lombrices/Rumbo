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
  continent_sort_order: 2,
  region_sort_order: 8,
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

  it('ordena por continente, región y nombre en español', async () => {
    const row = (
      name: string,
      continent: number,
      region: number,
    ): CountryRow => ({
      ...bolivia,
      iso_alpha3: name.slice(0, 3).toUpperCase(),
      name,
      continent_sort_order: continent,
      region_sort_order: region,
    });
    const repository = {
      findAll: vi
        .fn()
        .mockResolvedValue([
          row('Zambia', 4, 18),
          row('Österreich', 1, 4),
          row('Brasil', 2, 8),
          row('Argentina', 2, 8),
          row('Ávila', 2, 8),
        ]),
    };
    const service = new CountriesService(
      repository as unknown as CountriesRepository,
    );

    const names = (await service.findAll()).map((c) => c.name);

    expect(names).toEqual([
      'Österreich',
      'Argentina',
      'Ávila',
      'Brasil',
      'Zambia',
    ]);
  });

  it('filtra por continente y convierte el conteo de países en número', async () => {
    const repository = {
      findAll: vi.fn().mockResolvedValue([bolivia]),
      findContinents: vi
        .fn()
        .mockResolvedValue([
          { code: 'america', name: 'América', country_count: '35' },
        ]),
    };
    const service = new CountriesService(
      repository as unknown as CountriesRepository,
    );

    await service.findAll('america');
    expect(repository.findAll).toHaveBeenCalledWith({
      continentCode: 'america',
    });
    expect(await service.findContinents()).toEqual([
      { code: 'america', name: 'América', countryCount: 35 },
    ]);
  });
});
