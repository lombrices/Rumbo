export type QuestionType = 'country-to-capital' | 'capital-to-country';

/** Una opción de respuesta. Su `id` es el código ISO alpha-3 del país al que corresponde. */
export interface QuizOptionDto {
  id: string;
  /** Capital (en "país → capital") o nombre del país (en "capital → país"). */
  label: string;
  /** Bandera de la opción, solo en "capital → país". */
  flagCode: string | null;
}

export interface QuizQuestionDto {
  id: string;
  type: QuestionType;
  /** El jugador ya vio este país: la pregunta es un repaso. */
  isReview: boolean;
  /** País por el que se pregunta (o cuya capital se muestra). */
  country: { isoAlpha3: string; name: string; flagCode: string };
  /** Capital principal del país. */
  capital: string;
  options: QuizOptionDto[];
  correctOptionId: string;
}

export interface QuizLessonDto {
  id: string;
  continent: { code: string; name: string };
  questions: QuizQuestionDto[];
}
