import { ApiError, apiGet } from "./api";

/** Contrato de GET /lessons/quiz y /lessons/flags (backend/src/lessons/quiz.types.ts). */
export type QuizQuestionType = "country-to-capital" | "capital-to-country" | "flag-to-country";
/** Preguntas que se responden eligiendo un país. */
export type ChoiceQuestionType = QuizQuestionType | "map";
export type QuestionType = ChoiceQuestionType | "write-capital";

export interface QuizOption {
  /** Código ISO alpha-3 del país al que corresponde la opción. */
  id: string;
  label: string;
  flagCode: string | null;
}

/** Lo común a las preguntas de todos los modos. Al elegir, la respuesta correcta es siempre `country`. */
export interface LessonQuestion {
  id: string;
  type: QuestionType;
  /** El jugador ya vio este país: la pregunta es un repaso. */
  isReview: boolean;
  country: { isoAlpha3: string; name: string; flagCode: string };
  capital: string;
}

export interface QuizQuestion extends LessonQuestion {
  type: QuizQuestionType;
  options: QuizOption[];
  correctOptionId: string;
}

export interface MapQuestion extends LessonQuestion {
  type: "map";
}

export interface WriteQuestion extends LessonQuestion {
  type: "write-capital";
}

export interface Lesson<Q extends LessonQuestion = LessonQuestion> {
  id: string;
  continent: { code: string; name: string };
  questions: Q[];
}

export type QuizLesson = Lesson<QuizQuestion>;
/** Contrato de GET /lessons/map. */
export type MapLesson = Lesson<MapQuestion>;
/** Contrato de GET /lessons/write. */
export type WriteLesson = Lesson<WriteQuestion>;

/** Una lección nueva de Trivia. `null` si el continente no existe. */
export function getQuizLesson(continentCode: string): Promise<QuizLesson | null> {
  return getLesson<QuizLesson>("quiz", continentCode);
}

/** Una lección nueva de Banderas. `null` si el continente no existe. */
export function getFlagsLesson(continentCode: string): Promise<QuizLesson | null> {
  return getLesson<QuizLesson>("flags", continentCode);
}

/** Una lección nueva de Mapa. `null` si el continente no existe. */
export function getMapLesson(continentCode: string): Promise<MapLesson | null> {
  return getLesson<MapLesson>("map", continentCode);
}

/** Una lección nueva de Escribir. `null` si el continente no existe. */
export function getWriteLesson(continentCode: string): Promise<WriteLesson | null> {
  return getLesson<WriteLesson>("write", continentCode);
}

/** Con sesión, el backend elige los países según el dominio del jugador. */
async function getLesson<T>(
  kind: "quiz" | "flags" | "map" | "write",
  continentCode: string,
): Promise<T | null> {
  try {
    return await apiGet<T>(
      `/lessons/${kind}?continent=${encodeURIComponent(continentCode)}`,
      { session: true },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Contrato de POST /progress/answers (backend/src/progress/progress.types.ts). */
export interface AnswerInput {
  lessonId: string;
  isoAlpha3: string;
  questionType: ChoiceQuestionType;
  chosenOptionId: string;
}

export interface AnswerResult {
  isoAlpha3: string;
  correct: boolean;
  /** Nivel de dominio del país tras responder, de 0 a 5. */
  level: number;
  dueAt: string;
}

/** Contrato de POST /lessons/write/answers (backend/src/lessons/quiz.types.ts). */
export interface WriteAnswerInput {
  lessonId: string;
  isoAlpha3: string;
  /** Vacío si el jugador no lo sabe. */
  typedAnswer: string;
}

export interface WriteResult {
  isoAlpha3: string;
  /** "Casi" también cuenta como acierto. */
  correct: boolean;
  verdict: "correct" | "almost" | "wrong";
  /** Capital a la que corresponde lo escrito, o `null` si está mal. */
  matchedCapital: string | null;
  /** Nivel de dominio tras responder; `null` sin sesión (no se guarda). */
  level: number | null;
}
