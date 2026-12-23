/** Nivel máximo de dominio de un país (backend/src/progress/mastery-rules.ts). */
export const MAX_LEVEL = 5;

/** Contrato de GET /progress (backend/src/progress/progress.types.ts). */
export interface CountryProgress {
  isoAlpha3: string;
  /** De 0 a MAX_LEVEL. */
  level: number;
  /** Ya le toca repasarlo. */
  isDue: boolean;
}

export type ProgressStatus = "unseen" | "learning" | "mastered" | "due";

export const isMastered = (progress: CountryProgress | undefined) =>
  progress?.level === MAX_LEVEL;

/** Color de un país en el mapa de progreso. Lo pendiente de repaso se avisa aunque esté dominado. */
export function progressStatus(progress: CountryProgress | undefined): ProgressStatus {
  if (!progress) return "unseen";
  if (progress.isDue) return "due";
  return isMastered(progress) ? "mastered" : "learning";
}
