import type { QuestionType } from '../lessons/quiz.types.js';

/** Cuerpo de POST /progress/answers: el primer intento de una pregunta. */
export interface AnswerInput {
  lessonId: string;
  /** País por el que se preguntó. */
  isoAlpha3: string;
  questionType: QuestionType;
  /** Opción elegida o país tocado en el mapa (código ISO alpha-3 del país al que corresponde). */
  chosenOptionId: string;
}

export interface AnswerResultDto {
  isoAlpha3: string;
  correct: boolean;
  /** Nivel de dominio tras la respuesta, de 0 a 5. */
  level: number;
  /** Desde cuándo toca repasar el país (ISO 8601). */
  dueAt: string;
}
