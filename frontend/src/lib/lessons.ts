import { ApiError, apiGet } from "./api";

/** Contrato de GET /lessons/quiz (backend/src/lessons/quiz.types.ts). */
export type QuestionType = "country-to-capital" | "capital-to-country";

export interface QuizOption {
  /** Código ISO alpha-3 del país al que corresponde la opción. */
  id: string;
  label: string;
  flagCode: string | null;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  /** El jugador ya vio este país: la pregunta es un repaso. */
  isReview: boolean;
  country: { isoAlpha3: string; name: string; flagCode: string };
  capital: string;
  options: QuizOption[];
  correctOptionId: string;
}

export interface QuizLesson {
  id: string;
  continent: { code: string; name: string };
  questions: QuizQuestion[];
}

/**
 * Una lección nueva del continente. Con sesión, los países salen según el
 * dominio del jugador. `null` si el continente no existe.
 */
export async function getQuizLesson(continentCode: string): Promise<QuizLesson | null> {
  try {
    return await apiGet<QuizLesson>(
      `/lessons/quiz?continent=${encodeURIComponent(continentCode)}`,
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
