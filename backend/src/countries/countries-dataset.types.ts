/** Forma del archivo `src/database/seeds/countries.json`, generado por `npm run data:build`. */
export interface CountriesDataset {
  attribution: string[];
  continents: ContinentSeed[];
  regions: RegionSeed[];
  countries: CountrySeed[];
}

export interface ContinentSeed {
  code: string;
  name: string;
  sortOrder: number;
}

export interface RegionSeed {
  code: string;
  continentCode: string;
  name: string;
  sortOrder: number;
}

export interface CapitalSeed {
  name: string;
  /** Otras formas aceptadas al escribir, además de `name`. */
  variants: string[];
}

export interface CountrySeed {
  isoAlpha3: string;
  /** También es el código de la bandera en flag-icons (en minúsculas). */
  isoAlpha2: string;
  isoNumeric: string | null;
  name: string;
  officialName: string;
  regionCode: string;
  /** La primera es la capital principal. */
  capitals: CapitalSeed[];
  latitude: number;
  longitude: number;
  areaKm2: number;
  /** Id de la forma en world-atlas countries-50m; null si el país no tiene forma a esa escala. */
  mapShapeId: string | null;
}
