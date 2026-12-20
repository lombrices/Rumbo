import type { QuestionType } from '../lessons/lesson.types.js';

/** Primer intento de una pregunta, ya corregido. */
export interface GradedAnswer {
  lessonId: string;
  /** País por el que se preguntó. */
  isoAlpha3: string;
  questionType: QuestionType;
  correct: boolean;
}
