import type { CountryDto } from '../countries/country.types.js';
import { checkWrittenCapital, editDistance } from './answer-check.js';

function country(
  capitals: { name: string; variants?: string[] }[],
): CountryDto {
  return {
    isoAlpha3: 'TST',
    isoAlpha2: 'TS',
    flagCode: 'ts',
    name: 'Testlandia',
    officialName: 'República de Testlandia',
    continent: { code: 'test', name: 'Test' },
    region: { code: 'test', name: 'Test' },
    capitals: capitals.map((c, i) => ({
      name: c.name,
      isPrimary: i === 0,
      acceptedVariants: c.variants ?? [],
    })),
    latitude: 0,
    longitude: 0,
    areaKm2: 1,
    mapShapeId: null,
  };
}

const mexico = country([{ name: 'Ciudad de México' }]);
const ukraine = country([{ name: 'Kiev', variants: ['Kyiv'] }]);
const bolivia = country([{ name: 'Sucre' }, { name: 'La Paz' }]);

describe('checkWrittenCapital', () => {
  it.each([
    ['Ciudad de México'],
    ['ciudad de mexico'],
    ['  CIUDAD   DE MÉXICO '],
    ['ciudaddemexico'],
    ['Ciudad-de-México.'],
  ])('acepta "%s" sin importar mayúsculas, tildes ni espacios', (typed) => {
    expect(checkWrittenCapital(mexico, typed)).toEqual({
      verdict: 'correct',
      matchedCapital: 'Ciudad de México',
    });
  });

  it('acepta las variantes y dice a qué capital corresponden', () => {
    expect(checkWrittenCapital(ukraine, 'kyiv')).toEqual({
      verdict: 'correct',
      matchedCapital: 'Kiev',
    });
  });

  it('vale cualquier capital de un país con varias', () => {
    expect(checkWrittenCapital(bolivia, 'La Paz').matchedCapital).toBe(
      'La Paz',
    );
    expect(checkWrittenCapital(bolivia, 'sucre').verdict).toBe('correct');
  });

  it.each([
    ['ciudad de mexic', 'letra de menos'],
    ['ciudad de mexicoo', 'letra de más'],
    ['ciudad de mexuco', 'letra cambiada'],
    ['ciudad de mexcio', 'letras invertidas'],
  ])('"%s" (%s) es casi', (typed) => {
    expect(checkWrittenCapital(mexico, typed)).toEqual({
      verdict: 'almost',
      matchedCapital: 'Ciudad de México',
    });
  });

  it.each([
    ['ciudad de mesico x', 'dos errores'],
    ['', 'vacía'],
    ['   ', 'solo espacios'],
    ['Lima', 'otra capital'],
  ])('"%s" (%s) está mal', (typed) => {
    expect(checkWrittenCapital(mexico, typed)).toEqual({
      verdict: 'wrong',
      matchedCapital: null,
    });
  });

  it('no perdona errores en capitales muy cortas', () => {
    const peru = country([{ name: 'Lim' }]);
    expect(checkWrittenCapital(peru, 'lin').verdict).toBe('wrong');
    expect(
      checkWrittenCapital(country([{ name: 'Roma' }]), 'rima').verdict,
    ).toBe('almost');
  });
});

describe('editDistance', () => {
  it.each([
    ['abc', 'abc', 0],
    ['abc', 'abd', 1],
    ['abc', 'acb', 1],
    ['abc', 'ab', 1],
    ['abc', 'xyz', 2],
  ])('%s → %s = %i (con tope 1, devuelve como máximo 2)', (a, b, d) => {
    expect(editDistance(a, b, 1)).toBe(d);
  });
});
