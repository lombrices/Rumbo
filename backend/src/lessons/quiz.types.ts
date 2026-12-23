/** Tipos de pregunta de Trivia (opción múltiple). */
export type QuizQuestionType = 'country-to-capital' | 'capital-to-country';

/** Todos los tipos de pregunta; "map" es ubicar en el mapa el país de una capital. */
export type QuestionType = QuizQuestionType | 'map';

/** Una opción de respuesta. Su `id` es el código ISO alpha-3 del país al que corresponde. */
export interface QuizOptionDto {
  id: string;
  /** Capital (en "país → capital") o nombre del país (en "capital → país"). */
  label: string;
  /** Bandera de la opción, solo en "capital → país". */
  flagCode: string | null;
}

/** Lo común a las preguntas de todos los modos. */
export interface LessonQuestionDto {
  id: string;
  type: QuestionType;
  /** El jugador ya vio este país: la pregunta es un repaso. */
  isReview: boolean;
  /** País por el que se pregunta (o cuya capital se muestra). */
  country: { isoAlpha3: string; name: string; flagCode: string };
  /** Capital principal del país. */
  capital: string;
}

export interface QuizQuestionDto extends LessonQuestionDto {
  type: QuizQuestionType;
  options: QuizOptionDto[];
  correctOptionId: string;
}

export interface QuizLessonDto {
  id: string;
  continent: { code: string; name: string };
  questions: QuizQuestionDto[];
}

/** Pregunta del modo Mapa: la respuesta correcta es siempre `country`. */
export interface MapQuestionDto extends LessonQuestionDto {
  type: 'map';
}

export interface MapLessonDto {
  id: string;
  continent: { code: string; name: string };
  questions: MapQuestionDto[];
}
