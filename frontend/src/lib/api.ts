const API_URL = process.env.API_URL ?? "http://localhost:3001";

/** Error HTTP del backend, con el código para poder distinguir un 404. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** GET al backend NestJS desde el servidor de Next.js, con errores que dicen qué revisar. */
export async function apiGet<T>(path: string): Promise<T> {
  const url = `${API_URL}${path}`;
  let res: Response;
  try {
    res = await fetch(url);
  } catch (error) {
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
  return res.json();
}
