import { BadRequestException } from '@nestjs/common';
import { parseWriteAnswerInput } from './write-answer-input.js';

const valid = {
  lessonId: '0b6f3c1e-7a52-4d2b-9a43-2f1c8e7d6b5a',
  isoAlpha3: 'CHL',
  typedAnswer: 'santiago',
};

describe('parseWriteAnswerInput', () => {
  it('acepta lo escrito, y también vacío ("No lo sé")', () => {
    expect(parseWriteAnswerInput({ ...valid, extra: 1 })).toEqual(valid);
    expect(parseWriteAnswerInput({ ...valid, typedAnswer: '' })).toEqual({
      ...valid,
      typedAnswer: '',
    });
  });

  it.each([
    ['sin cuerpo', undefined],
    ['lessonId que no es UUID', { ...valid, lessonId: 'abc' }],
    ['ISO en minúsculas', { ...valid, isoAlpha3: 'chl' }],
    ['sin texto', { ...valid, typedAnswer: undefined }],
    ['un texto enorme', { ...valid, typedAnswer: 'a'.repeat(101) }],
  ])('responde 400 con %s', (_, body) => {
    expect(() => parseWriteAnswerInput(body)).toThrow(BadRequestException);
  });
});
