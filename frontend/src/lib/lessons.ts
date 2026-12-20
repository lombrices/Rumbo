import { ApiError, apiGet } from "./api";

/** Contratos de /lessons (backend/src/lessons/lesson.types.ts y answer-input.ts). */
export type ChoiceQuestionType = "country-to-capital" | "capital-to-country";
export type QuestionType = ChoiceQuestionType | "write-capital";

export interface QuizOption {
  /** Código ISO alpha-3 del país al que corresponde la opción. */
  id: string;
  label: string;
  flagCode: string | null;
}

interface QuestionBase {
  id: string;
  /** El jugador ya vio este país: la pregunta es un repaso. */
  isReview: boolean;
  country: { isoAlpha3: string; name: string; flagCode: string };
  /** Capital principal del país. */
  capital: string;
}

export interface ChoiceQuestion extends QuestionBase {
  type: ChoiceQuestionType;
  options: QuizOption[];
  correctOptionId: string;
}

/** Escribir la capital: la respuesta la revisa el backend. */
export interface WriteQuestion extends QuestionBase {
  type: "write-capital";
}

export type Question = ChoiceQuestion | WriteQuestion;

export type PathLessonKind = "elegir" | "escribir";

export interface Lesson {
  id: string;
  continent: { code: string; name: string };
  /** null en la lección de repaso. */
  pathLesson: {
    key: string;
    kind: PathLessonKind;
    title: string;
    unit: { code: string; name: string };
    nextKey: string | null;
  } | null;
  questions: Question[];
}

export type PathLessonStatus = "locked" | "current" | "available" | "completed";

export interface PathLesson {
  key: string;
  kind: PathLessonKind;
  title: string;
  status: PathLessonStatus;
  countries: { isoAlpha3: string; name: string; flagCode: string }[];
}

export interface Path {
  continent: { code: string; name: string };
  units: { code: string; name: string; lessons: PathLesson[] }[];
  completedCount: number;
  lessonCount: number;
  /** Países con repaso pendiente (0 sin sesión). */
  reviewsDue: number;
}

export type AnswerInput = { lessonId: string; isoAlpha3: string } & (
  | { questionType: ChoiceQuestionType; chosenOptionId: string }
  | { questionType: "write-capital"; typedAnswer: string }
);

export interface AnswerResult {
  isoAlpha3: string;
  /** "Casi" también cuenta como acierto. */
  correct: boolean;
  verdict: "correct" | "almost" | "wrong";
  capital: string;
  /** Capital a la que corresponde lo escrito ("La Paz" en Bolivia), o null. */
  matchedCapital: string | null;
  /** Dominio del país tras responder, de 0 a 5; null sin sesión. */
  level: number | null;
  dueAt: string | null;
}

/** Devuelve null si el backend responde 404 (continente o lección inexistente). */
async function orNull<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Camino de lecciones de un continente, con el avance del jugador si tiene sesión. */
export function getPath(continentCode: string): Promise<Path | null> {
  return orNull(
    apiGet<Path>(`/lessons/path?continent=${encodeURIComponent(continentCode)}`, {
      session: true,
    }),
  );
}

/**
 * Una partida nueva de una lección del camino. "locked" si el jugador con
 * sesión todavía no la abre (falta terminar la anterior).
 */
export async function getPathLesson(key: string): Promise<Lesson | "locked" | null> {
  try {
    return await orNull(
      apiGet<Lesson>(`/lessons/path/${encodeURIComponent(key)}`, { session: true }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return "locked";
    throw error;
  }
}

/**
 * Lección de repaso del continente. Con sesión, los países salen según el
 * dominio del jugador (lo pendiente primero).
 */
export function getReviewLesson(continentCode: string): Promise<Lesson | null> {
  return orNull(
    apiGet<Lesson>(`/lessons/quiz?continent=${encodeURIComponent(continentCode)}`, {
      session: true,
    }),
  );
}
