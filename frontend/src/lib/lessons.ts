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

/** Una lección nueva, con países al azar del continente. `null` si el continente no existe. */
export async function getQuizLesson(continentCode: string): Promise<QuizLesson | null> {
  try {
    return await apiGet<QuizLesson>(
      `/lessons/quiz?continent=${encodeURIComponent(continentCode)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
