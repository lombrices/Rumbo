export type ChoiceQuestionType = 'country-to-capital' | 'capital-to-country';
export type QuestionType = ChoiceQuestionType | 'write-capital';

export const QUESTION_TYPES: readonly QuestionType[] = [
  'country-to-capital',
  'capital-to-country',
  'write-capital',
];

/** Una opción de respuesta. Su `id` es el código ISO alpha-3 del país al que corresponde. */
export interface QuizOptionDto {
  id: string;
  /** Capital (en "país → capital") o nombre del país (en "capital → país"). */
  label: string;
  /** Bandera de la opción, solo en "capital → país". */
  flagCode: string | null;
}

interface QuestionBase {
  id: string;
  /** El jugador ya vio este país: la pregunta es un repaso. */
  isReview: boolean;
  /** País por el que se pregunta (o cuya capital se muestra). */
  country: { isoAlpha3: string; name: string; flagCode: string };
  /** Capital principal del país. */
  capital: string;
}

/** Pregunta de opción múltiple. */
export interface ChoiceQuestionDto extends QuestionBase {
  type: ChoiceQuestionType;
  options: QuizOptionDto[];
  correctOptionId: string;
}

/** Pregunta de escribir la capital: la respuesta la revisa el servidor. */
export interface WriteQuestionDto extends QuestionBase {
  type: 'write-capital';
}

export type QuestionDto = ChoiceQuestionDto | WriteQuestionDto;

/** Lección del camino a la que pertenece una partida. */
export interface PathLessonRefDto {
  key: string;
  kind: PathLessonKind;
  /** "Elegir 1", "Escribir 2"... */
  title: string;
  unit: { code: string; name: string };
  /** Lección siguiente del camino del continente, o null si es la última. */
  nextKey: string | null;
}

export interface LessonDto<Q extends QuestionDto = QuestionDto> {
  id: string;
  continent: { code: string; name: string };
  /** null en la lección de repaso, que no es parte del camino. */
  pathLesson: PathLessonRefDto | null;
  questions: Q[];
}

export type PathLessonKind = 'elegir' | 'escribir';

/**
 * locked: falta terminar la anterior. current: la que sigue. available: se
 * puede jugar (sin sesión, todas). completed: ya terminada; se puede repetir.
 */
export type PathLessonStatus = 'locked' | 'current' | 'available' | 'completed';

export interface PathLessonDto {
  key: string;
  kind: PathLessonKind;
  title: string;
  status: PathLessonStatus;
  countries: { isoAlpha3: string; name: string; flagCode: string }[];
}

export interface PathUnitDto {
  code: string;
  name: string;
  lessons: PathLessonDto[];
}

export interface PathDto {
  continent: { code: string; name: string };
  units: PathUnitDto[];
  completedCount: number;
  lessonCount: number;
  /** Países del continente con repaso pendiente (0 sin sesión). */
  reviewsDue: number;
}
