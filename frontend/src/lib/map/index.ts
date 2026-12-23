import { cacheLife } from "next/cache";
import { getCountries } from "../countries";
import { buildContinentMap, type ContinentMap } from "./build-map";

export type { ContinentMap, MapCountry } from "./build-map";

/** Mapa de un continente con sus países. `null` si no tiene encuadre. */
export async function getContinentMap(continentCode: string): Promise<ContinentMap | null> {
  "use cache";
  cacheLife("hours");
  const countries = await getCountries();
  return buildContinentMap(
    continentCode,
    countries.filter((c) => c.continent.code === continentCode),
  );
}
