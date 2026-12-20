import { BadRequestException } from '@nestjs/common';
import {
  QUESTION_TYPES,
  type ChoiceQuestionType,
  type QuestionType,
} from './lesson.types.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_ALPHA3 = /^[A-Z]{3}$/;
/** Más que cualquier capital; evita revisar textos enormes. */
export const MAX_TYPED_LENGTH = 100;

/** Cuerpo de POST /lessons/answers: el primer intento de una pregunta. */
export type AnswerInput = {
  lessonId: string;
  /** País por el que se preguntó. */
  isoAlpha3: string;
} & (
  | {
      questionType: ChoiceQuestionType;
      /** Opción elegida (código ISO alpha-3 del país al que corresponde). */
      chosenOptionId: string;
    }
  | {
      questionType: 'write-capital';
      /** Lo que escribió el jugador. */
      typedAnswer: string;
    }
);

/** Valida el cuerpo de POST /lessons/answers; responde 400 con lo que falla. */
export function parseAnswerInput(body: unknown): AnswerInput {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<
    string,
    unknown
  >;
  const errors: string[] = [];
  const check = (ok: boolean, message: string) => ok || errors.push(message);

  check(
    typeof b.lessonId === 'string' && UUID.test(b.lessonId),
    '"lessonId" debe ser un UUID',
  );
  check(
    typeof b.isoAlpha3 === 'string' && ISO_ALPHA3.test(b.isoAlpha3),
    '"isoAlpha3" debe ser un código ISO alpha-3',
  );
  const typeOk = QUESTION_TYPES.includes(b.questionType as QuestionType);
  check(typeOk, `"questionType" debe ser ${QUESTION_TYPES.join(', ')}`);
  if (b.questionType === 'write-capital') {
    check(
      typeof b.typedAnswer === 'string' &&
        b.typedAnswer.length <= MAX_TYPED_LENGTH,
      `"typedAnswer" debe ser un texto de hasta ${MAX_TYPED_LENGTH} caracteres`,
    );
  } else if (typeOk) {
    check(
      typeof b.chosenOptionId === 'string' && ISO_ALPHA3.test(b.chosenOptionId),
      '"chosenOptionId" debe ser un código ISO alpha-3',
    );
  }
  if (errors.length > 0) throw new BadRequestException(errors);

  const base = {
    lessonId: b.lessonId as string,
    isoAlpha3: b.isoAlpha3 as string,
  };
  return b.questionType === 'write-capital'
    ? {
        ...base,
        questionType: 'write-capital',
        typedAnswer: b.typedAnswer as string,
      }
    : {
        ...base,
        questionType: b.questionType as ChoiceQuestionType,
        chosenOptionId: b.chosenOptionId as string,
      };
}

/** Respuesta de POST /lessons/answers. */
export interface AnswerResultDto {
  isoAlpha3: string;
  /** "Casi" también cuenta como acierto. */
  correct: boolean;
  verdict: 'correct' | 'almost' | 'wrong';
  /** Capital principal del país (para mostrarla tras un fallo o un "casi"). */
  capital: string;
  /** Capital a la que corresponde lo escrito (Bolivia: "La Paz"), o null. */
  matchedCapital: string | null;
  /** Dominio tras responder, de 0 a 5; null sin sesión (no se guarda). */
  level: number | null;
  /** Desde cuándo toca repasar el país (ISO 8601); null sin sesión. */
  dueAt: string | null;
}
