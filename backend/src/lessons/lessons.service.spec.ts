import { NotFoundException } from '@nestjs/common';
import type { CountriesService } from '../countries/countries.service.js';
import type { CountryDto } from '../countries/country.types.js';
import { LessonsService } from './lessons.service.js';

const country = (iso: string): CountryDto => ({
  isoAlpha3: iso,
  isoAlpha2: iso.slice(0, 2),
  flagCode: iso.slice(0, 2).toLowerCase(),
  name: `País ${iso}`,
  officialName: `República de ${iso}`,
  continent: { code: 'oceania', name: 'Oceanía' },
  region: { code: 'polinesia', name: 'Polinesia' },
  capitals: [{ name: `Capital ${iso}`, isPrimary: true, acceptedVariants: [] }],
  latitude: 0,
  longitude: 0,
  areaKm2: 1,
  mapShapeId: null,
});

describe('LessonsService', () => {
  it('arma una lección con los países del continente pedido', async () => {
    const countries = {
      findAll: vi
        .fn()
        .mockResolvedValue(['AAA', 'BBB', 'CCC', 'DDD', 'EEE'].map(country)),
    };
    const service = new LessonsService(
      countries as unknown as CountriesService,
    );

    const lesson = await service.createQuiz('oceania');

    expect(countries.findAll).toHaveBeenCalledWith('oceania');
    expect(lesson.continent).toEqual({ code: 'oceania', name: 'Oceanía' });
    expect(lesson.questions).toHaveLength(5);
    expect(lesson.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('responde 404 si el continente no existe', async () => {
    const countries = { findAll: vi.fn().mockResolvedValue([]) };
    const service = new LessonsService(
      countries as unknown as CountriesService,
    );

    await expect(service.createQuiz('atlantida')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
