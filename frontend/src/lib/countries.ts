import { apiGet } from "./api";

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

/** Contrato de GET /continents. */
export interface Continent {
  code: string;
  name: string;
  countryCount: number;
}

export function getCountries(): Promise<Country[]> {
  return apiGet<Country[]>("/countries");
}

export function getContinents(): Promise<Continent[]> {
  return apiGet<Continent[]>("/continents");
}
