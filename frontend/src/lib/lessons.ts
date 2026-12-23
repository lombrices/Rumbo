import { ApiError, apiGet } from "./api";

/** Contrato de GET /lessons/quiz (backend/src/lessons/quiz.types.ts). */
export type QuizQuestionType = "country-to-capital" | "capital-to-country";
export type QuestionType = QuizQuestionType | "map";

export interface QuizOption {
  /** Código ISO alpha-3 del país al que corresponde la opción. */
  id: string;
  label: string;
  flagCode: string | null;
}

/** Lo común a las preguntas de Trivia y Mapa. La respuesta correcta es siempre `country`. */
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

export interface Lesson<Q extends LessonQuestion = LessonQuestion> {
  id: string;
  continent: { code: string; name: string };
  questions: Q[];
}

export type QuizLesson = Lesson<QuizQuestion>;
/** Contrato de GET /lessons/map. */
export type MapLesson = Lesson<MapQuestion>;

/** Una lección nueva de Trivia. `null` si el continente no existe. */
export function getQuizLesson(continentCode: string): Promise<QuizLesson | null> {
  return getLesson<QuizLesson>("quiz", continentCode);
}

/** Una lección nueva de Mapa. `null` si el continente no existe. */
export function getMapLesson(continentCode: string): Promise<MapLesson | null> {
  return getLesson<MapLesson>("map", continentCode);
}

/** Con sesión, el backend elige los países según el dominio del jugador. */
async function getLesson<T>(kind: "quiz" | "map", continentCode: string): Promise<T | null> {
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
  questionType: QuestionType;
  chosenOptionId: string;
}

export interface AnswerResult {
  isoAlpha3: string;
  correct: boolean;
  /** Nivel de dominio del país tras responder, de 0 a 5. */
  level: number;
  dueAt: string;
}
