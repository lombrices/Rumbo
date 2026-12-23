import { BadRequestException } from '@nestjs/common';
import type { QuestionType } from '../lessons/quiz.types.js';
import type { AnswerInput } from './progress.types.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_ALPHA3 = /^[A-Z]{3}$/;
const QUESTION_TYPES: readonly QuestionType[] = [
  'country-to-capital',
  'capital-to-country',
  'map',
];

/** Valida el cuerpo de POST /progress/answers; responde 400 con lo que falla. */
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
  check(
    QUESTION_TYPES.includes(b.questionType as QuestionType),
    `"questionType" debe ser ${QUESTION_TYPES.join(', ')}`,
  );
  check(
    typeof b.chosenOptionId === 'string' && ISO_ALPHA3.test(b.chosenOptionId),
    '"chosenOptionId" debe ser un código ISO alpha-3',
  );
  if (errors.length > 0) throw new BadRequestException(errors);

  return {
    lessonId: b.lessonId as string,
    isoAlpha3: b.isoAlpha3 as string,
    questionType: b.questionType as QuestionType,
    chosenOptionId: b.chosenOptionId as string,
  };
}
