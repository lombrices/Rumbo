/** Un punto de la Tierra, en grados. */
export interface GeoPoint {
  longitude: number;
  latitude: number;
}

/** El mismo punto como una flecha de largo 1 desde el centro de la Tierra. */
export type Vector = [x: number, y: number, z: number];

const RADIANS = Math.PI / 180;
const EARTH_RADIUS_KM = 6371;

export function toVector({ longitude, latitude }: GeoPoint): Vector {
  const lon = longitude * RADIANS;
  const lat = latitude * RADIANS;
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

export function toPoint([x, y, z]: Vector): GeoPoint {
  return {
    longitude: Math.atan2(y, x) / RADIANS,
    latitude: Math.atan2(z, Math.hypot(x, y)) / RADIANS,
  };
}

/** La misma longitud, entre -180 y 180. */
export const wrapLongitude = (longitude: number) => ((((longitude + 180) % 360) + 360) % 360) - 180;

/** Grados entre dos puntos por el camino más corto, de 0 a 180. */
export function angleBetween(a: GeoPoint, b: GeoPoint): number {
  const [ax, ay, az] = toVector(a);
  const [bx, by, bz] = toVector(b);
  const cross = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  return Math.atan2(cross, ax * bx + ay * by + az * bz) / RADIANS;
}

/** Kilómetros entre dos puntos, de 10 en 10: el centro de un país es aproximado. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  return Math.round((angleBetween(a, b) * RADIANS * EARTH_RADIUS_KM) / 10) * 10;
}

/** Hacia dónde queda `b` visto desde `a`: 0 es el norte y 90, el este. */
export function bearing(a: GeoPoint, b: GeoPoint): number {
  const turn = (b.longitude - a.longitude) * RADIANS;
  const latA = a.latitude * RADIANS;
  const latB = b.latitude * RADIANS;
  const east = Math.sin(turn) * Math.cos(latB);
  const north = Math.cos(latA) * Math.sin(latB) - Math.sin(latA) * Math.cos(latB) * Math.cos(turn);
  return (Math.atan2(east, north) / RADIANS + 360) % 360;
}

const WINDS = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];

/** Nombre del rumbo: 90 es "este". */
export const windName = (degrees: number) => WINDS[Math.round(degrees / 45) % 8];

/** 1190 → "1.190 km". */
export const formatKm = (km: number) => `${groupThousands(km)} km`;

/** 1285216 → "1.285.216". */
export const groupThousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");

/** El camino más corto entre dos puntos, sobre la superficie. */
export function pathBetween(a: GeoPoint, b: GeoPoint, steps = 48): Vector[] {
  const from = toVector(a);
  const to = toVector(b);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return normalize([0, 1, 2].map((axis) => from[axis] * (1 - t) + to[axis] * t) as Vector);
  });
}

export function normalize([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}
