import { cacheLife } from "next/cache";
import { getCountries } from "./countries";

/** Lo que las pantallas con globo usan de cada país. */
export interface AtlasCountry {
  isoAlpha3: string;
  name: string;
  /** La principal, si tiene varias. */
  capital: string;
  /** Las demás capitales y otras formas de escribirlas, para el buscador. */
  otherCapitals: string[];
  flagCode: string;
  continentCode: string;
  region: string;
  areaKm2: number;
  longitude: number;
  latitude: number;
  /** Su forma en /globo.json; `null` si es demasiado chico para tener una. */
  mapShapeId: string | null;
}

/**
 * Todos los países. Hay que llamarla después de leer algo de la petición (la
 * sesión o los parámetros): si no, Next.js la ejecuta al compilar, sin backend.
 */
export async function getAtlas(): Promise<AtlasCountry[]> {
  "use cache";
  cacheLife("hours");
  const countries = await getCountries();
  return countries.map((c) => {
    const main = c.capitals.find((capital) => capital.isPrimary) ?? c.capitals[0];
    return {
      isoAlpha3: c.isoAlpha3,
      name: c.name,
      capital: main.name,
      otherCapitals: c.capitals
        .flatMap(({ name, acceptedVariants }) => [name, ...acceptedVariants])
        .filter((name) => name !== main.name),
      flagCode: c.flagCode,
      continentCode: c.continent.code,
      region: c.region.name,
      areaKm2: c.areaKm2,
      longitude: c.longitude,
      latitude: c.latitude,
      mapShapeId: c.mapShapeId,
    };
  });
}
