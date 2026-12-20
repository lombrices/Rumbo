import { ApiError, apiGet, publicApiUrl } from "./api";

/** Contrato de GET /auth/me (backend/src/auth/auth.types.ts). */
export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

/** El jugador con sesión iniciada, o `null` si juega sin cuenta. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    return await apiGet<User>("/auth/me", { session: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const googleLoginUrl = () => publicApiUrl("/auth/google");
