import { type GeoPoint, toPoint, wrapLongitude } from "@/lib/globe/geo";
import type { GeometryRing, GlobeGeometry } from "./geometry";

/**
 * El globo cortado en gajos, como el papel con que se arma uno: cada gajo cubre
 * 30 grados de longitud y se angosta hacia los polos. El dibujo mide 1200 × 600.
 */
export const GORES = { count: 12, width: 100, height: 600 };

/** El primer corte pasa por el estrecho de Bering, para no partir Asia ni América. */
const FIRST_CUT = -169;
const DEGREES = 360 / GORES.count;
/** Grados que cada forma sigue más allá del corte, para que ahí no se le vea un borde. */
const OVERLAP = 5;
/** Los puntos más juntos que esto se dibujan como uno solo. */
const MIN_STEP = 0.6;

/** La parte de un país que cae en un gajo, como atributo `d` de un trazo SVG. */
export interface GorePart {
  shapeId: string;
  path: string;
}

type Flat = [longitude: number, latitude: number];

const centerOfGore = (gore: number) => FIRST_CUT + DEGREES * (gore + 0.5);

/** Dónde cae un punto que está a estos grados del centro de un gajo. */
function place(gore: number, fromCenter: number, latitude: number) {
  const radius = GORES.height / Math.PI;
  const lat = (latitude * Math.PI) / 180;
  return {
    x: GORES.width * (gore + 0.5) + radius * ((fromCenter * Math.PI) / 180) * Math.cos(lat),
    y: radius * (Math.PI / 2 - lat),
  };
}

export function placeOnGores({ longitude, latitude }: GeoPoint) {
  const gore = Math.floor((wrapLongitude(longitude - FIRST_CUT - 180) + 180) / DEGREES);
  return place(gore, wrapLongitude(longitude - centerOfGore(gore)), latitude);
}

/** El contorno de un gajo. */
export function goreOutline(gore: number): string {
  const latitudes = Array.from({ length: 37 }, (_, i) => 90 - i * 5);
  const edge = (side: number) => latitudes.map((lat) => place(gore, (side * DEGREES) / 2, lat));
  return toPath([...edge(-1), ...edge(1).reverse()]);
}

/** Lo que cae en cada gajo de cada país. */
export function buildGores(geometry: GlobeGeometry): GorePart[][] {
  const shapes = [...geometry.shapes].map(([shapeId, { rings }]) => ({
    shapeId,
    rings: rings.map((ring) => unroll(geometry, ring)),
  }));
  return Array.from({ length: GORES.count }, (_, gore) =>
    shapes.flatMap(({ shapeId, rings }) => {
      const path = rings.map((ring) => cutRing(ring, gore)).join("");
      return path ? [{ shapeId, path }] : [];
    }),
  );
}

/** Un anillo con las longitudes seguidas: al cruzar el meridiano 180 no vuelven a empezar. */
function unroll({ points, starts }: GlobeGeometry, { lines }: GeometryRing): Flat[] {
  const ring: Flat[] = [];
  const visit = (i: number) => {
    const at = toPoint([points[i * 3], points[i * 3 + 1], points[i * 3 + 2]]);
    const last = ring.at(-1)?.[0] ?? at.longitude;
    ring.push([last + wrapLongitude(at.longitude - last), at.latitude]);
  };
  for (const line of lines) {
    const index = line < 0 ? ~line : line;
    const [first, last] = [starts[index], starts[index + 1] - 1];
    if (line < 0) for (let i = last; i >= first; i--) visit(i);
    else for (let i = first; i <= last; i++) visit(i);
  }
  // La Antártida da la vuelta completa: se cierra pasando por el polo.
  const [from, to] = [ring[0][0], ring[ring.length - 1][0]];
  if (Math.abs(to - from) > 180) ring.push([to, -90], [from, -90]);
  return ring;
}

/** La parte de un anillo que cae en un gajo. */
function cutRing(ring: Flat[], gore: number): string {
  const center = centerOfGore(gore);
  const reach = DEGREES / 2 + OVERLAP;
  // Las longitudes seguidas pueden pasarse de 180: se prueba también una vuelta antes y una después.
  const cuts = [center - 360, center, center + 360].map((meridian) => {
    const eastPart = cutAt(ring, meridian - reach, 1);
    const part = cutAt(eastPart, meridian + reach, -1);
    return part.map(([longitude, latitude]) => place(gore, longitude - meridian, latitude));
  });
  return cuts.map(toPath).join("");
}

/** La parte de un anillo que está al este (`side` 1) o al oeste (-1) de un meridiano. */
function cutAt(ring: Flat[], meridian: number, side: 1 | -1): Flat[] {
  const isInside = ([longitude]: Flat) => (longitude - meridian) * side >= 0;
  return ring.flatMap((point, i): Flat[] => {
    const last = ring.at(i - 1)!;
    const kept = isInside(point) ? [point] : [];
    if (isInside(last) === isInside(point)) return kept;
    const share = (meridian - last[0]) / (point[0] - last[0]);
    return [[meridian, last[1] + share * (point[1] - last[1])], ...kept];
  });
}

function toPath(points: { x: number; y: number }[]): string {
  let last = { x: Infinity, y: Infinity };
  const kept = points.filter(({ x, y }) => {
    if (Math.abs(x - last.x) + Math.abs(y - last.y) < MIN_STEP) return false;
    last = { x, y };
    return true;
  });
  if (kept.length < 3) return "";
  return `M${kept.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
}
