import { BodyValidator } from '../common/body-validator.js';

/** Más que cualquier capital; evita revisar textos enormes. */
export const MAX_TYPED_LENGTH = 100;

/** Cuerpo de POST /lessons/write/answers. */
export interface WriteAnswerInput {
  lessonId: string;
  /** País por el que se preguntó. */
  isoAlpha3: string;
  /** Lo que escribió el jugador; vacío si no lo sabe. */
  typedAnswer: string;
}

/** Valida el cuerpo de POST /lessons/write/answers; responde 400 con lo que falla. */
export function parseWriteAnswerInput(body: unknown): WriteAnswerInput {
  const fields = new BodyValidator(body);
  const input = {
    lessonId: fields.uuid('lessonId'),
    isoAlpha3: fields.isoAlpha3('isoAlpha3'),
    typedAnswer: fields.text('typedAnswer', MAX_TYPED_LENGTH),
  };
  fields.assertValid();
  return input;
}
