import { ApiError, apiGet } from "./api";
import type { CountryProgress } from "./mastery";

/** Dominio de los países que el jugador ya respondió. `null` si no hay sesión. */
export async function getProgress(): Promise<CountryProgress[] | null> {
  try {
    return await apiGet<CountryProgress[]>("/progress", { session: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
