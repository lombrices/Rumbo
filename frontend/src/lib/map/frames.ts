import {
  geoAzimuthalEqualArea,
  geoConicConformal,
  geoEqualEarth,
  geoMercator,
  type GeoProjection,
} from "d3-geo";

/** Encuadre de un mapa. */
export interface MapFrame {
  projection: () => GeoProjection;
  /** Puntos [longitud, latitud] que deben caber en el encuadre inicial. */
  fit: [number, number][];
}

/**
 * Encuadre por continente (códigos de la tabla `continents`). Está elegido a
 * mano porque algunos países se salen del continente: Rusia llega al Pacífico,
 * y Kiribati queda a ambos lados del meridiano 180.
 */
export const MAP_FRAMES: Record<string, MapFrame> = {
  europa: {
    projection: () => geoConicConformal().rotate([-15, 0]).parallels([40, 62]),
    fit: [
      [-24, 65],
      [-10, 36],
      [15, 34.2],
      [33.5, 34.3],
      [50, 50],
      [27, 71.3],
      [55, 62],
    ],
  },
  america: {
    projection: () => geoAzimuthalEqualArea().rotate([85, -12]),
    fit: [
      [-166, 62],
      [-125, 72],
      [-65, 80],
      [-34, -7],
      [-70, -56],
      [-54, 48],
    ],
  },
  asia: {
    projection: () => geoAzimuthalEqualArea().rotate([-88, -28]),
    fit: [
      [26, 38],
      [35, 28],
      [44, 12],
      [70, 55.5],
      [95, -9],
      [141, -9],
      [146, 45],
      [120, 53.5],
    ],
  },
  africa: {
    projection: () => geoAzimuthalEqualArea().rotate([-17, -2]),
    fit: [
      [-25.5, 16],
      [-10, 37.5],
      [11, 37.5],
      [20, -35],
      [60, -20.3],
      [52, 12],
    ],
  },
  oceania: {
    projection: () => geoMercator().rotate([-163, 0]),
    fit: [
      [112, -25],
      [147, -44],
      [168, -47.5],
      [131, 12],
      [172, 15],
      [-168, -14],
    ],
  },
};

/**
 * El mundo completo, sin la Antártida. Girado 11° para que el corte pase por el
 * estrecho de Bering y no parta Rusia.
 */
export const WORLD_FRAME: MapFrame = {
  projection: () => geoEqualEarth().rotate([-11, 0]),
  fit: [
    [-168.9, 0],
    [-169.1, 0],
    [11, 80],
    [11, -56],
  ],
};
