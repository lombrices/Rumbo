export interface CapitalDto {
  name: string;
  isPrimary: boolean;
  acceptedVariants: string[];
}

export interface CountryDto {
  isoAlpha3: string;
  isoAlpha2: string;
  /** Código para flag-icons: `fi fi-${flagCode}`. */
  flagCode: string;
  name: string;
  officialName: string;
  continent: { code: string; name: string };
  region: { code: string; name: string };
  capitals: CapitalDto[];
  latitude: number;
  longitude: number;
  areaKm2: number;
  mapShapeId: string | null;
}

export interface ContinentDto {
  code: string;
  name: string;
  countryCount: number;
}
