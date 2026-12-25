import type { GeoPoint } from "@/lib/globe/geo";
import { type GlobeShapes, UNITS_PER_DEGREE } from "@/lib/globe/shapes";

/** Las formas de /globo.json listas para dibujar: cada punto es un vector, y girarlo es una multiplicación. */
export interface GlobeGeometry {
  /** Los puntos de todas las líneas, seguidos: x, y, z, x, y, z… */
  points: Float32Array;
  /** Punto en que empieza cada línea; el último valor es el total de puntos. */
  starts: Uint32Array;
  /** Por `mapShapeId`. */
  shapes: Map<string, GeometryShape>;
}

export interface GeometryShape {
  center: GeoPoint;
  /** Largo de su territorio más grande, en grados. */
  size: number;
  rings: GeometryRing[];
}

export interface GeometryRing {
  /** Líneas que lo forman, en orden; `~n` es la línea n recorrida al revés. */
  lines: number[];
  /** Una esfera que lo contiene: permite saltarse lo que no se ve. */
  x: number;
  y: number;
  z: number;
  reach: number;
}

/** Un país que se puede pintar, tocar o señalar en el globo. */
export interface GlobeCountry extends GeoPoint {
  isoAlpha3: string;
  /** Su forma en /globo.json. Sin ella se dibuja como un punto. */
  mapShapeId: string | null;
}

export const shapeOf = (geometry: GlobeGeometry, country: GlobeCountry) =>
  country.mapShapeId ? geometry.shapes.get(country.mapShapeId) : undefined;

/** Punto que representa a un país: el centro de su territorio más grande. */
export const centerOf = (geometry: GlobeGeometry, country: GlobeCountry): GeoPoint =>
  shapeOf(geometry, country)?.center ?? country;

/** Largo de un país, en grados. */
export const sizeOf = (geometry: GlobeGeometry, country: GlobeCountry): number =>
  shapeOf(geometry, country)?.size ?? 0;

export function decodeShapes({ lines, shapes }: GlobeShapes): GlobeGeometry {
  const starts = new Uint32Array(lines.length + 1);
  lines.forEach((line, i) => (starts[i + 1] = starts[i] + line.length / 2));
  const points = new Float32Array(starts[lines.length] * 3);

  const radians = Math.PI / 180 / UNITS_PER_DEGREE;
  let at = 0;
  for (const line of lines) {
    let longitude = 0;
    let latitude = 0;
    for (let i = 0; i < line.length; i += 2) {
      longitude += line[i];
      latitude += line[i + 1];
      const lat = latitude * radians;
      points[at++] = Math.cos(lat) * Math.cos(longitude * radians);
      points[at++] = Math.cos(lat) * Math.sin(longitude * radians);
      points[at++] = Math.sin(lat);
    }
  }

  return {
    points,
    starts,
    shapes: new Map(
      shapes.map(({ id, longitude, latitude, size, polygons }) => [
        id,
        {
          center: { longitude, latitude },
          size,
          rings: polygons.flat().map((ring) => ({ lines: ring, ...boundingSphere(ring) })),
        },
      ]),
    ),
  };

  function boundingSphere(ring: number[]) {
    const indexes = ring.flatMap((line) => {
      const i = line < 0 ? ~line : line;
      return Array.from({ length: starts[i + 1] - starts[i] }, (_, n) => (starts[i] + n) * 3);
    });
    const mean = (axis: number) =>
      indexes.reduce((sum, i) => sum + points[i + axis], 0) / indexes.length;
    const [x, y, z] = [mean(0), mean(1), mean(2)];
    const reach = indexes.reduce(
      (max, i) => Math.max(max, Math.hypot(points[i] - x, points[i + 1] - y, points[i + 2] - z)),
      0,
    );
    return { x, y, z, reach };
  }
}
