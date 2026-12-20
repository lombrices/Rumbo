import { BadRequestException } from '@nestjs/common';
import { parseAnswerInput } from './answer-input.js';

const valid = {
  lessonId: '0b6f3c1e-7a52-4d2b-9a43-2f1c8e7d6b5a',
  isoAlpha3: 'CHL',
  questionType: 'country-to-capital',
  chosenOptionId: 'ARG',
};

const written = {
  lessonId: valid.lessonId,
  isoAlpha3: 'CHL',
  questionType: 'write-capital',
  typedAnswer: 'santiago',
};

describe('parseAnswerInput', () => {
  it('acepta una respuesta de opción múltiple', () => {
    expect(parseAnswerInput({ ...valid, extra: 1 })).toEqual(valid);
  });

  it('acepta una respuesta escrita, sin opción elegida', () => {
    expect(parseAnswerInput({ ...written, chosenOptionId: 'X' })).toEqual(
      written,
    );
  });

  it.each([
    ['sin cuerpo', undefined],
    ['lessonId que no es UUID', { ...valid, lessonId: 'abc' }],
    ['ISO en minúsculas', { ...valid, isoAlpha3: 'chl' }],
    ['tipo desconocido', { ...valid, questionType: 'map' }],
    ['opción vacía', { ...valid, chosenOptionId: '' }],
    ['escribir sin texto', { ...written, typedAnswer: undefined }],
    ['escribir con texto enorme', { ...written, typedAnswer: 'a'.repeat(101) }],
  ])('responde 400 con %s', (_, body) => {
    expect(() => parseAnswerInput(body)).toThrow(BadRequestException);
  });
});
