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
  const res = await fetch(`${API_URL}/countries`);
  if (!res.ok) {
    throw new Error(`No se pudo cargar la lista de países (HTTP ${res.status})`);
  }
  return res.json();
}
