import { normalizeAnswer } from './answer-normalization.js';

describe('normalizeAnswer', () => {
  it('ignora mayúsculas, tildes y puntuación', () => {
    expect(normalizeAnswer('Ciudad de México')).toBe('ciudad de mexico');
    expect(normalizeAnswer('  BOGOTÁ ')).toBe('bogota');
    expect(normalizeAnswer('Washington D. C.')).toBe(
      normalizeAnswer('washington dc'.replace('dc', 'd.c.')),
    );
    expect(normalizeAnswer("N'Djamena")).toBe('n djamena');
  });

  it('trata la ñ como n, igual que las tildes', () => {
    expect(normalizeAnswer('España')).toBe('espana');
  });
});
