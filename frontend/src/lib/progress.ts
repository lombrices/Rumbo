import { ApiError, apiGet } from "./api";
import type { CountryProgress, MasteryTopic } from "./mastery";

/** Dominio (de capitales o de banderas) de los países que el jugador ya respondió. `null` si no hay sesión. */
export async function getProgress(topic: MasteryTopic): Promise<CountryProgress[] | null> {
  try {
    return await apiGet<CountryProgress[]>(`/progress?topic=${topic}`, { session: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
