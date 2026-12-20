/** Contrato de GET /countries (backend/src/countries/country.types.ts). */
export interface Capital {
  name: string;
  isPrimary: boolean;
  acceptedVariants: string[];
}

export interface Country {
  isoAlpha3: string;
  isoAlpha2: string;
  flagCode: string;
  name: string;
  officialName: string;
  continent: { code: string; name: string };
  region: { code: string; name: string };
  capitals: Capital[];
  latitude: number;
  longitude: number;
  areaKm2: number;
  mapShapeId: string | null;
}

const API_URL = process.env.API_URL ?? "http://localhost:3001";

export async function getCountries(): Promise<Country[]> {
  const url = `${API_URL}/countries`;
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
    throw new Error(
      `El backend respondió HTTP ${res.status} en ${url}. Revisa el error en la terminal del backend.`,
    );
  }
  return res.json();
}
