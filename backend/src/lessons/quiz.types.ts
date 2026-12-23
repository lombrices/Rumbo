import type { WriteVerdict } from './answer-check.js';

/** Tipos de pregunta de Trivia. */
export type TriviaQuestionType = 'country-to-capital' | 'capital-to-country';
/** Preguntas de opción múltiple; "flag-to-country" (Banderas) es reconocer la bandera de un país. */
export type QuizQuestionType = TriviaQuestionType | 'flag-to-country';

/** Preguntas que se responden eligiendo un país; "map" es ubicarlo en el mapa. */
export type ChoiceQuestionType = QuizQuestionType | 'map';

/** Todos los tipos de pregunta; "write-capital" es escribir la capital de un país. */
export type QuestionType = ChoiceQuestionType | 'write-capital';

/** Una opción de respuesta. Su `id` es el código ISO alpha-3 del país al que corresponde. */
export interface QuizOptionDto {
  id: string;
  /** Capital (en "país → capital") o nombre del país (en las demás). */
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

/** Lección de Trivia o de Banderas. */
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

/** Pregunta del modo Escribir: vale cualquier capital del país. */
export interface WriteQuestionDto extends LessonQuestionDto {
  type: 'write-capital';
}

export interface WriteLessonDto {
  id: string;
  continent: { code: string; name: string };
  questions: WriteQuestionDto[];
}

/** Respuesta de POST /lessons/write/answers. */
export interface WriteResultDto {
  isoAlpha3: string;
  /** "Casi" también cuenta como acierto. */
  correct: boolean;
  verdict: WriteVerdict;
  /** Capital a la que corresponde lo escrito (Bolivia: "La Paz"), o null si está mal. */
  matchedCapital: string | null;
  /** Dominio tras la respuesta, de 0 a 5; null sin sesión (no se guarda). */
  level: number | null;
}
