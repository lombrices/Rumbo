import type { GeoPoint } from "./geo";

/** Una parte del globo: su centro y los grados a la redonda que deben verse. */
export interface GlobeFrame extends GeoPoint {
  radius: number;
}

/**
 * Encuadre de cada continente (códigos de la tabla `continents`). Está elegido
 * a mano porque algunos países se salen del continente: Rusia llega al
 * Pacífico, y Kiribati queda a ambos lados del meridiano 180.
 */
export const CONTINENT_FRAMES: Record<string, GlobeFrame> = {
  europa: { longitude: 13, latitude: 52, radius: 23 },
  america: { longitude: -80, latitude: 12, radius: 64 },
  asia: { longitude: 86, latitude: 27, radius: 48 },
  africa: { longitude: 18, latitude: 3, radius: 40 },
  oceania: { longitude: 157, latitude: -16, radius: 40 },
};
