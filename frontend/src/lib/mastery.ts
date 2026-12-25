/** Nivel máximo de dominio de un país (backend/src/progress/mastery-rules.ts). */
export const MAX_LEVEL = 5;

/** Lo que se aprende de cada país; cada tema tiene su propio dominio. */
export type MasteryTopic = "capital" | "flag";

/** Pantalla de progreso de cada tema. */
export const PROGRESS_HREF: Record<MasteryTopic, string> = {
  capital: "/progreso",
  flag: "/progreso?ver=banderas",
};

/** Contrato de GET /progress (backend/src/progress/progress.types.ts). */
export interface CountryProgress {
  isoAlpha3: string;
  /** De 0 a MAX_LEVEL. */
  level: number;
  /** Ya le toca repasarlo. */
  isDue: boolean;
  /** Primeros intentos acertados, y todos los primeros intentos. */
  correctCount: number;
  answerCount: number;
}

/** Color de un país en el globo: lo conoce si tiene algún punto, y lo domina si los tiene todos. */
export function progressTone(progress: CountryProgress): "unknown" | "known" | "mastered" {
  if (progress.level === 0) return "unknown";
  return progress.level === MAX_LEVEL ? "mastered" : "known";
}
