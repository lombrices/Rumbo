import { geoArea, geoCentroid, geoPath } from "d3-geo";
import type { Feature, MultiPolygon, Polygon, Position } from "geojson";
import { feature, merge } from "topojson-client";
import {
  filter,
  filterWeight,
  presimplify,
  simplify,
  sphericalRingArea,
  sphericalTriangleArea,
} from "topojson-simplify";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlasJson from "world-atlas/countries-50m.json";
import { MAP_FRAMES, type MapFrame, WORLD_FRAME } from "./frames";

type Shape = Polygon | MultiPolygon;
type AtlasObject = GeometryCollection<{ name: string }>;

/** Lo que el mapa necesita de cada país (viene de GET /countries). */
export interface MapSource {
  isoAlpha3: string;
  name: string;
  latitude: number;
  longitude: number;
  mapShapeId: string | null;
}

export interface MapCountry {
  isoAlpha3: string;
  name: string;
  /** Atributo `d` del path; vacío si el país no tiene forma a esta escala. */
  path: string;
  /** Punto que representa al país: el centro de su isla o territorio más grande. */
  x: number;
  y: number;
  /** Lado mayor de ese territorio en unidades del mapa: decide si necesita un círculo. */
  size: number;
}

export interface GameMap {
  width: number;
  height: number;
  countries: MapCountry[];
  /** Tierra que no es de los países del mapa: se dibuja de fondo y no se puede tocar. */
  backdrop: string;
}

const WIDTH = 1000;
/** Cuánta tierra se dibuja fuera del encuadre, en veces su tamaño, para pantallas de otra proporción. */
const OVERSCAN = 1;

/**
 * El juego no cuenta estos territorios como países (ver el alcance de los 197);
 * se dibujan dentro del país al que pertenecen según la ONU.
 */
const MERGED_SHAPES: Record<string, string> = {
  Somaliland: "706",
  "N. Cyprus": "196",
};

/**
 * Países cuyo punto no es su isla más grande. Kiribati: Tarawa, la capital, está
 * a 3.000 km de Kiritimati.
 */
const ANCHORS: Record<string, [number, number]> = { KIR: [173, 1.4] };

type Mergeable = Parameters<typeof merge>[1];
type Atlas = Topology<{ countries: AtlasObject }>;
const atlas = atlasJson as unknown as Atlas;

/** Detalle que se quita del fondo (área en estereorradianes), donde no se juega. */
const BACKDROP_MIN_AREA = 1e-6;
/** Lo mismo para los países del mapa mundial: con el zoom al máximo, unos pocos píxeles. */
const WORLD_MIN_AREA = 1e-6;

/** Clave de una forma, igual a `mapShapeId`: el código numérico o, si no tiene, el nombre. */
function mapKey(g: AtlasObject["geometries"][number]): string {
  const key = g.id === undefined ? (g.properties as { name: string }).name : String(g.id);
  return MERGED_SHAPES[key] ?? key;
}

/** Dibuja el mapa de un continente. `null` si el continente no tiene encuadre. */
export function buildContinentMap(
  continentCode: string,
  sources: MapSource[],
): GameMap | null {
  const frame = MAP_FRAMES[continentCode];
  return frame ? buildMap(frame, sources, atlas) : null;
}

/** Dibuja el mundo completo, con menos detalle: son muchas más formas y se ven más chicas. */
export function buildWorldMap(sources: MapSource[]): GameMap {
  return buildMap(WORLD_FRAME, sources, simplifyAtlas(WORLD_MIN_AREA));
}

/** `shapesAtlas`: el atlas, con el detalle que deben tener los países. */
function buildMap(frame: MapFrame, sources: MapSource[], shapesAtlas: Atlas): GameMap {
  const projection = frame.projection();
  projection.fitWidth(WIDTH, { type: "MultiPoint", coordinates: frame.fit });
  const path = geoPath(projection).digits(1);
  const height = Math.ceil(path.bounds({ type: "MultiPoint", coordinates: frame.fit })[1][1]);
  projection.clipExtent([
    [-WIDTH * OVERSCAN, -height * OVERSCAN],
    [WIDTH * (1 + OVERSCAN), height * (1 + OVERSCAN)],
  ]);

  const shapes = groupShapes(shapesAtlas);
  const playable = new Set(sources.map((s) => s.mapShapeId));
  const countries = sources.map((source): MapCountry => {
    const shape = source.mapShapeId ? shapes.get(source.mapShapeId) : undefined;
    const main = shape && largestPolygon(shape);
    const [x, y] = projection(
      ANCHORS[source.isoAlpha3] ??
        (main ? geoCentroid(main) : [source.longitude, source.latitude]),
    )!;
    const [[x0, y0], [x1, y1]] = main ? path.bounds(main) : [[0, 0], [0, 0]];
    return {
      isoAlpha3: source.isoAlpha3,
      name: source.name,
      path: (shape && path(shape)) ?? "",
      x: round(x),
      y: round(y),
      size: round(Math.max(x1 - x0, y1 - y0)),
    };
  });

  // Unida en una sola forma: sin fronteras interiores pesa menos y se lee como fondo.
  const background = backdropAtlas();
  const others = background.objects.countries.geometries.filter(
    (g) => !playable.has(mapKey(g)),
  );
  const backdrop = path(merge(background, others as Mergeable)) ?? "";
  return { width: WIDTH, height, countries, backdrop };
}

/** `filterWeight` llama con (anillo, esInterior), pero sus tipos solo declaran el anillo. */
const ringArea = sphericalRingArea as Parameters<typeof filterWeight>[2];

function simplifyAtlas(minArea: number): Atlas {
  return simplify(presimplify(atlas, sphericalTriangleArea), minArea) as Atlas;
}

function backdropAtlas(): Atlas {
  const simple = simplifyAtlas(BACKDROP_MIN_AREA);
  // Sin los islotes, que son la mayor parte del peso y de fondo no se ven.
  return filter(simple, filterWeight(simple, BACKDROP_MIN_AREA * 10, ringArea)) as Atlas;
}

/** Formas del atlas por clave; une las que comparten clave y las de MERGED_SHAPES. */
function groupShapes(atlas: Atlas): Map<string, Shape> {
  const groups = new Map<string, AtlasObject["geometries"]>();
  for (const geometry of atlas.objects.countries.geometries) {
    const key = mapKey(geometry);
    groups.set(key, [...(groups.get(key) ?? []), geometry]);
  }
  return new Map(
    [...groups].map(([key, geometries]) => [
      key,
      geometries.length === 1
        ? (feature(atlas, geometries[0]) as Feature<Shape>).geometry
        : merge(atlas, geometries as Mergeable),
    ]),
  );
}

function largestPolygon(shape: Shape): Polygon {
  const polygons: Position[][][] =
    shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates;
  const asPolygon = (coordinates: Position[][]): Polygon => ({ type: "Polygon", coordinates });
  return polygons
    .map(asPolygon)
    .reduce((best, p) => (geoArea(p) > geoArea(best) ? p : best));
}

const round = (n: number) => Math.round(n * 10) / 10;
