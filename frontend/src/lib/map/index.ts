import { cacheLife } from "next/cache";
import { type Country, getCountries } from "../countries";
import { buildContinentMap, buildWorldMap, type GameMap } from "./build-map";

export type { GameMap, MapCountry } from "./build-map";

/** Mapa de un continente con sus países. `null` si no tiene encuadre. */
export async function getContinentMap(continentCode: string): Promise<GameMap | null> {
  "use cache";
  cacheLife("hours");
  const countries = await getCountries();
  return buildContinentMap(
    continentCode,
    countries.filter((c) => c.continent.code === continentCode),
  );
}

/** Mapa del mundo con todos los países, y los datos de cada uno. */
export async function getWorldMap(): Promise<{ map: GameMap; countries: Country[] }> {
  "use cache";
  cacheLife("hours");
  const countries = await getCountries();
  return { map: buildWorldMap(countries), countries };
}
