import { cookies } from "next/headers";

const API_URL = (process.env.API_URL ?? "http://localhost:3001").replace(/\/$/, "");

/** Cookie de sesión que crea el backend al entrar con Google. */
export const SESSION_COOKIE = "rumbo_session";

/** Error HTTP del backend, con el código para poder distinguir un 404 o un 401. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  /** Reenvía la cookie de sesión del jugador al backend. */
  session?: boolean;
}

/**
 * Llamada al backend NestJS desde el servidor de Next.js, con errores que dicen
 * qué revisar. Devuelve `undefined` cuando el backend responde sin cuerpo (204).
 */
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, session = false }: RequestOptions = {},
): Promise<T> {
  const url = `${API_URL}${path}`;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (session) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (token) headers.Cookie = `${SESSION_COOKIE}=${token}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    // Next.js cancela la petición cuando reinicia el render (al llenar la caché
    // en desarrollo) y la repite: no es una falla del backend.
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new Error(
      `No se pudo conectar con el backend en ${url}. ¿Está corriendo (npm run start:dev en backend/)?`,
      { cause: error },
    );
  }
  if (!res.ok) {
    throw new ApiError(
      `El backend respondió HTTP ${res.status} en ${url}. Revisa el error en la terminal del backend.`,
      res.status,
    );
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export function apiGet<T>(path: string, options: Omit<RequestOptions, "method"> = {}) {
  return apiFetch<T>(path, options);
}

/**
 * URL pública del backend, para enlaces que abre el navegador (el login con
 * Google). En Vercel es el mismo dominio de la web (ver vercel.json) y API_URL
 * es interna; en local, por defecto, es la misma API_URL.
 */
export function publicApiUrl(path: string): string {
  const base = process.env.PUBLIC_API_URL ?? (process.env.VERCEL ? "" : API_URL);
  return `${base}${path}`;
}
