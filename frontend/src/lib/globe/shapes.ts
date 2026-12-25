/** Formas de los países para dibujar el globo. Las sirve /globo.json. */
export interface GlobeShapes {
  /**
   * Costas y fronteras, cada una una sola vez aunque la compartan dos países:
   * longitud, latitud, longitud, latitud… en centésimas de grado, y cada punto
   * es la diferencia con el anterior.
   */
  lines: number[][];
  shapes: GlobeShape[];
}

export interface GlobeShape {
  /** El mismo código que `mapShapeId` en los países. */
  id: string;
  /** Punto que representa al país: el centro de su isla o territorio más grande. */
  longitude: number;
  latitude: number;
  /** Largo de ese territorio, en grados. */
  size: number;
  /** Polígonos → anillos → líneas que los forman. `~n` es la línea n recorrida al revés. */
  polygons: number[][][];
}

export const SHAPES_URL = "/globo.json";
/** Los números de `lines` por cada grado. */
export const UNITS_PER_DEGREE = 100;
