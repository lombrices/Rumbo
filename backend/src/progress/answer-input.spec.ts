import { BadRequestException } from '@nestjs/common';
import { parseAnswerInput } from './answer-input.js';

const valid = {
  lessonId: '0b6f3c1e-7a52-4d2b-9a43-2f1c8e7d6b5a',
  isoAlpha3: 'CHL',
  questionType: 'country-to-capital',
  chosenOptionId: 'ARG',
};

describe('parseAnswerInput', () => {
  it('acepta un cuerpo válido', () => {
    expect(parseAnswerInput({ ...valid, extra: 1 })).toEqual(valid);
  });

  it.each(['map', 'flag-to-country'])('acepta el tipo %s', (questionType) => {
    const body = { ...valid, questionType };
    expect(parseAnswerInput(body)).toEqual(body);
  });

  it.each([
    ['sin cuerpo', undefined],
    ['lessonId que no es UUID', { ...valid, lessonId: 'abc' }],
    ['ISO en minúsculas', { ...valid, isoAlpha3: 'chl' }],
    ['tipo desconocido', { ...valid, questionType: 'otro' }],
    ['una respuesta escrita', { ...valid, questionType: 'write-capital' }],
    ['opción vacía', { ...valid, chosenOptionId: '' }],
  ])('responde 400 con %s', (_, body) => {
    expect(() => parseAnswerInput(body)).toThrow(BadRequestException);
  });
});
