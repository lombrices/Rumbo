import { BodyValidator } from '../common/body-validator.js';
import type { ChoiceQuestionType } from '../lessons/quiz.types.js';
import type { AnswerInput } from './progress.types.js';

const QUESTION_TYPES: readonly ChoiceQuestionType[] = [
  'country-to-capital',
  'capital-to-country',
  'flag-to-country',
  'map',
];

/** Valida el cuerpo de POST /progress/answers; responde 400 con lo que falla. */
export function parseAnswerInput(body: unknown): AnswerInput {
  const fields = new BodyValidator(body);
  const input = {
    lessonId: fields.uuid('lessonId'),
    isoAlpha3: fields.isoAlpha3('isoAlpha3'),
    questionType: fields.oneOf('questionType', QUESTION_TYPES),
    chosenOptionId: fields.isoAlpha3('chosenOptionId'),
  };
  fields.assertValid();
  return input;
}
