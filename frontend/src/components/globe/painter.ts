import { pathBetween, toVector, type Vector } from "@/lib/globe/geo";
import { centerOf, type GeometryRing, type GlobeCountry, shapeOf, sizeOf } from "./geometry";
import { BORDER, CORAL, type GlobeTone, INK, TONES, YELLOW } from "./palette";
import type { GlobeProjection, GlobeView } from "./projection";

export interface GlobeRoute {
  from: string;
  to: string;
  dotted?: boolean;
}

/** Qué se dibuja sobre el globo. Los países se nombran por su código ISO alpha-3. */
export interface GlobeScene {
  countries: GlobeCountry[];
  tones: Record<string, GlobeTone>;
  /** Color de los países que no están en `tones`. */
  countryTone: GlobeTone;
  /** Color de la tierra que no es de `countries`. */
  landTone: GlobeTone;
  /** Países con borde de repaso. */
  dueIds?: ReadonlySet<string>;
  /** País con el borde marcado, sin perder su color. */
  outlinedId?: string | null;
  routes?: GlobeRoute[];
  /** País con la bandera plantada. */
  flagId?: string | null;
}

/** Con menos profundidad que esto, un país está de canto en el borde del globo. */
const MIN_DEPTH = 0.08;
/** Margen de un toque alrededor de un país chico: en el mar hay más que sobre otro país. */
const TOUCH_AT_SEA_PX = 22;
const TOUCH_ON_LAND_PX = 12;
const DEEP_SEA = "#1a37b8";

const GRATICULE: Vector[][] = [
  ...range(-180, 150, 30).map((longitude) =>
    range(-80, 80, 5).map((latitude) => toVector({ longitude, latitude })),
  ),
  ...range(-60, 60, 30).map((latitude) =>
    range(-180, 180, 5).map((longitude) => toVector({ longitude, latitude })),
  ),
];

interface PaintOptions {
  hoveredId: string | null;
  /** De 0 a 1, cuánto se ha dibujado de las rutas y de la bandera. */
  reveal: number;
  moving: boolean;
}

export function paintGlobe(
  ctx: CanvasRenderingContext2D,
  projection: GlobeProjection,
  view: GlobeView,
  scene: GlobeScene,
  { hoveredId, reveal, moving }: PaintOptions,
) {
  projection.look(view, moving);
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  paintSea(ctx, projection, view);

  const toneOf = (c: GlobeCountry) => TONES[scene.tones[c.isoAlpha3] ?? scene.countryTone];
  const countryByShape = new Map(scene.countries.map((c) => [c.mapShapeId, c]));
  const ringsByFill = new Map<string, GeometryRing[]>();
  for (const [shapeId, shape] of projection.geometry.shapes) {
    const country = countryByShape.get(shapeId);
    const { fill } = country ? toneOf(country) : TONES[scene.landTone];
    const rings = shape.rings.filter((ring) => projection.isVisible(ring));
    ringsByFill.set(fill, [...(ringsByFill.get(fill) ?? []), ...rings]);
  }
  for (const [fill, rings] of ringsByFill) {
    ctx.beginPath();
    for (const ring of rings) projection.traceRing(ctx, ring);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // Cada frontera se dibuja una vez, aunque sea de dos países.
  const lines = new Set([...ringsByFill.values()].flat().flatMap((r) => r.lines.map(unsigned)));
  ctx.beginPath();
  for (const line of lines) projection.traceLine(ctx, line);
  stroke(ctx, BORDER, 0.9);

  const hovered = scene.countries.find((c) => c.isoAlpha3 === hoveredId);
  if (hovered) {
    ctx.beginPath();
    for (const ring of visibleRings(projection, hovered)) projection.traceRing(ctx, ring);
    ctx.fillStyle = "rgb(23 18 61 / 0.14)";
    ctx.fill();
  }

  // Los bordes marcados van al final, para que el vecino no los tape.
  const outlines = scene.countries.map((country) => {
    const isDue = scene.dueIds?.has(country.isoAlpha3);
    const outline = country.isoAlpha3 === scene.outlinedId ? 3.5 : toneOf(country).outline;
    return { country, width: outline ?? (isDue ? 1.8 : 0), color: outline || !isDue ? INK : CORAL };
  });
  outlines.sort((a, b) => a.width - b.width);
  for (const { country, width, color } of outlines) {
    if (!width) continue;
    ctx.beginPath();
    for (const ring of visibleRings(projection, country)) {
      for (const line of ring.lines) projection.traceLine(ctx, unsigned(line));
    }
    stroke(ctx, color, width);
  }
  for (const { country, width, color } of outlines) {
    paintDot(ctx, projection, view, country, toneOf(country).fill, width ? { width, color } : null);
  }

  paintShade(ctx, view);

  for (const { from, to, dotted } of scene.routes ?? []) {
    const start = scene.countries.find((c) => c.isoAlpha3 === from);
    const end = scene.countries.find((c) => c.isoAlpha3 === to);
    if (!start || !end) continue;
    const path = pathBetween(centerOf(projection.geometry, start), centerOf(projection.geometry, end));
    ctx.beginPath();
    projection.tracePoints(ctx, path.slice(0, Math.ceil(path.length * Math.min(1, reveal / 0.7))));
    ctx.setLineDash(dotted ? [1, 9] : []);
    stroke(ctx, INK, 4);
    ctx.setLineDash([]);
  }

  const flagged = scene.countries.find((c) => c.isoAlpha3 === scene.flagId);
  if (flagged) paintFlag(ctx, projection, flagged, scene.routes?.length ? (reveal - 0.6) / 0.4 : reveal);
}

/** País que está bajo un punto del lienzo. Hay que haber apuntado antes la proyección. */
export function countryAt(
  projection: GlobeProjection,
  view: GlobeView,
  countries: GlobeCountry[],
  x: number,
  y: number,
): string | null {
  const land = projection.pointAt(x, y)
    ? countries.find((c) => projection.contains(shapeOf(projection.geometry, c)?.rings ?? [], x, y))
    : undefined;
  let found = land?.isoAlpha3 ?? null;
  let nearest = land ? TOUCH_ON_LAND_PX : TOUCH_AT_SEA_PX;
  for (const country of countries) {
    const size = sizeOnScreen(projection, view, country);
    if (size > (land ? dotRadius(view) * 2 : TOUCH_AT_SEA_PX * 2)) continue;
    const center = projection.project(toVector(centerOf(projection.geometry, country)));
    const distance = Math.hypot(center.x - x, center.y - y);
    if (center.depth > MIN_DEPTH && distance < nearest) {
      nearest = distance;
      found = country.isoAlpha3;
    }
  }
  return found;
}

function visibleRings(projection: GlobeProjection, country: GlobeCountry): GeometryRing[] {
  return shapeOf(projection.geometry, country)?.rings.filter((ring) => projection.isVisible(ring)) ?? [];
}

const sizeOnScreen = (projection: GlobeProjection, view: GlobeView, country: GlobeCountry) =>
  sizeOf(projection.geometry, country) * pixelsPerDegree(view);

const pixelsPerDegree = (view: GlobeView) => (view.radius * Math.PI) / 180;

/** Radio de los puntos que marcan países muy chicos: crecen al acercarse. */
const dotRadius = (view: GlobeView) =>
  Math.min(5.5, Math.max(2.4, 0.7 * pixelsPerDegree(view) ** 0.95));

function paintDot(
  ctx: CanvasRenderingContext2D,
  projection: GlobeProjection,
  view: GlobeView,
  country: GlobeCountry,
  fill: string,
  outline: { width: number; color: string } | null,
) {
  const radius = outline ? Math.max(6.5, dotRadius(view)) : dotRadius(view);
  if (sizeOnScreen(projection, view, country) > radius * 2) return;
  const { x, y, depth } = projection.project(toVector(centerOf(projection.geometry, country)));
  if (depth < MIN_DEPTH) return;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  stroke(ctx, outline?.color ?? BORDER, outline ? Math.min(outline.width, 2.5) : 0.9);
}

function paintSea(ctx: CanvasRenderingContext2D, projection: GlobeProjection, view: GlobeView) {
  const { x, y, radius } = view;
  ctx.beginPath();
  ctx.ellipse(x, y + radius + 5, radius * 0.7, radius * 0.075, 0, 0, 2 * Math.PI);
  ctx.fillStyle = "rgb(23 18 61 / 0.18)";
  ctx.fill();

  const sea = lightFromTopLeft(ctx, view);
  sea.addColorStop(0, "#4d7dff");
  sea.addColorStop(0.55, "#2454ea");
  sea.addColorStop(1, DEEP_SEA);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = sea;
  ctx.fill();

  ctx.beginPath();
  for (const line of GRATICULE) projection.tracePoints(ctx, line);
  stroke(ctx, "rgb(255 255 255 / 0.2)", 1);
}

/** La sombra que le da volumen y el borde, encima de la tierra y del mar. */
function paintShade(ctx: CanvasRenderingContext2D, view: GlobeView) {
  const shade = lightFromTopLeft(ctx, view);
  shade.addColorStop(0.6, "rgb(23 18 61 / 0)");
  shade.addColorStop(1, "rgb(23 18 61 / 0.42)");
  ctx.beginPath();
  ctx.arc(view.x, view.y, view.radius, 0, 2 * Math.PI);
  ctx.fillStyle = shade;
  ctx.fill();
  // Un país amarillo en la orilla se confundiría con el fondo de la página.
  stroke(ctx, DEEP_SEA, 2);
}

function lightFromTopLeft(ctx: CanvasRenderingContext2D, { x, y, radius }: GlobeView) {
  const lightX = x - radius * 0.28;
  const lightY = y - radius * 0.4;
  return ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, radius * 1.56);
}

/** La bandera cae desde arriba mientras aparece. */
function paintFlag(
  ctx: CanvasRenderingContext2D,
  projection: GlobeProjection,
  country: GlobeCountry,
  progress: number,
) {
  const { x, y, depth } = projection.project(toVector(centerOf(projection.geometry, country)));
  if (depth < 0 || progress <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, progress * 2);
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 3.5, 0, 0, 2 * Math.PI);
  ctx.fillStyle = "rgb(23 18 61 / 0.4)";
  ctx.fill();
  ctx.translate(0, -24 * (1 - Math.min(1, progress)));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -52);
  stroke(ctx, INK, 4.5);
  ctx.beginPath();
  for (const [px, py] of [[2, -52], [40, -52], [32, -40], [40, -28], [2, -28]]) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fillStyle = YELLOW;
  ctx.fill();
  stroke(ctx, INK, 3);
  ctx.restore();
}

function stroke(ctx: CanvasRenderingContext2D, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const unsigned = (line: number) => (line < 0 ? ~line : line);

function range(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
}
