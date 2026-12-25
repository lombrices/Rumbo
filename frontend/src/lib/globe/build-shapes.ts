import { geoArea, geoCentroid, geoDistance } from "d3-geo";
import type { Polygon, Position } from "geojson";
import { feature, mergeArcs } from "topojson-client";
import { presimplify, sphericalTriangleArea } from "topojson-simplify";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlasJson from "world-atlas/countries-50m.json";
import { type GlobeShape, type GlobeShapes, UNITS_PER_DEGREE } from "./shapes";

type AtlasObject = GeometryCollection<{ name: string }>;
type AtlasGeometry = AtlasObject["geometries"][number];
type Atlas = Topology<{ countries: AtlasObject }>;
/** Anillos de un polígono; cada anillo es la lista de sus líneas en el atlas. */
type PolygonLines = number[][];

const atlas = atlasJson as unknown as Atlas;

/**
 * El juego no cuenta estos territorios como países (ver el alcance de los 197);
 * se dibujan dentro del país al que pertenecen según la ONU.
 */
const MERGED_SHAPES: Record<string, string> = {
  Somaliland: "706",
  "N. Cyprus": "196",
};

/**
 * Países cuyo punto no es su isla más grande. Kiribati (296): Tarawa, la capital,
 * está a 3.000 km de Kiritimati.
 */
const ANCHORS: Record<string, [number, number]> = { "296": [173, 1.4] };

/** Detalle que se quita, como área en estereorradianes: con el globo al máximo, unos pocos píxeles. */
const MIN_DETAIL = 1e-6;
/** Los países chicos conservan más detalle: al menos esta fracción de su propia área. */
const SMALL_COUNTRY_DETAIL = 1 / 150;
/** Una isla más chica que esto no se dibuja, salvo que el país sea un archipiélago de islas así. */
const MIN_ISLAND = 1e-6;
const MIN_ISLAND_SHARE = 0.2;

/** Las formas de todos los países del atlas, con sus fronteras sin repetir y sin el detalle que no se ve. */
export function buildShapes(): GlobeShapes {
  const countries = [...groupByCountry()].map(([id, geometries]) => {
    const polygons = polygonsOf(geometries)
      .map((lines) => ({ lines, area: geoArea(toPolygon(lines)) }))
      .sort((a, b) => b.area - a.area);
    const [main] = polygons;
    const minIsland = Math.min(MIN_ISLAND, main.area * MIN_ISLAND_SHARE);
    return { id, main, polygons: polygons.filter((p) => p.area >= minIsland) };
  });

  // Una frontera entre un país grande y uno chico guarda el detalle que necesita el chico.
  const detail = new Map<number, number>();
  for (const { polygons } of countries) {
    for (const { lines, area } of polygons) {
      const wanted = Math.min(MIN_DETAIL, area * SMALL_COUNTRY_DETAIL);
      for (const line of lines.flat()) {
        const index = line < 0 ? ~line : line;
        detail.set(index, Math.min(detail.get(index) ?? Infinity, wanted));
      }
    }
  }

  // Solo viajan las líneas que se usan, con números nuevos.
  const weighted = presimplify(atlas, sphericalTriangleArea).arcs as Position[][];
  const used = [...detail.keys()];
  const newIndex = new Map(used.map((index, i) => [index, i]));
  const renumber = (line: number) => (line < 0 ? ~newIndex.get(~line)! : newIndex.get(line)!);

  return {
    lines: used.map((index) => encodeLine(weighted[index], detail.get(index)!)),
    shapes: countries.map(({ id, main, polygons }): GlobeShape => {
      const territory = toPolygon(main.lines);
      const center = ANCHORS[id] ?? geoCentroid(territory);
      return {
        id,
        longitude: round(center[0]),
        latitude: round(center[1]),
        size: round(sizeInDegrees(territory)),
        polygons: polygons.map(({ lines }) => lines.map((ring) => ring.map(renumber))),
      };
    }),
  };
}

/** Clave de una forma, igual a `mapShapeId`: el código numérico o, si no tiene, el nombre. */
function mapKey(g: AtlasGeometry): string {
  const key = g.id === undefined ? (g.properties as { name: string }).name : String(g.id);
  return MERGED_SHAPES[key] ?? key;
}

function groupByCountry(): Map<string, AtlasGeometry[]> {
  const groups = new Map<string, AtlasGeometry[]>();
  for (const geometry of atlas.objects.countries.geometries) {
    const key = mapKey(geometry);
    groups.set(key, [...(groups.get(key) ?? []), geometry]);
  }
  return groups;
}

/** Los polígonos de un país. Si el atlas lo trae en varias partes, se unen sin la frontera entre ellas. */
function polygonsOf(geometries: AtlasGeometry[]): PolygonLines[] {
  const [geometry] =
    geometries.length === 1
      ? geometries
      : [mergeArcs(atlas, geometries as Parameters<typeof mergeArcs>[1])];
  if (geometry.type === "Polygon") return [geometry.arcs as PolygonLines];
  return geometry.type === "MultiPolygon" ? (geometry.arcs as PolygonLines[]) : [];
}

function toPolygon(lines: PolygonLines): Polygon {
  return feature(atlas, { type: "Polygon", arcs: lines }).geometry as Polygon;
}

/** Del centro al punto más lejano, por dos. */
function sizeInDegrees(territory: Polygon): number {
  const center = geoCentroid(territory);
  const radius = Math.max(
    ...territory.coordinates[0].map((p) => geoDistance(center, p as [number, number])),
  );
  return (radius * 2 * 180) / Math.PI;
}

/** `points` trae en la tercera posición cuánto detalle aporta cada punto (los extremos, infinito). */
function encodeLine(points: Position[], minDetail: number): number[] {
  const encoded: number[] = [];
  let x = 0;
  let y = 0;
  for (const [longitude, latitude, weight] of points) {
    if (weight < minDetail) continue;
    const nextX = Math.round(longitude * UNITS_PER_DEGREE);
    const nextY = Math.round(latitude * UNITS_PER_DEGREE);
    encoded.push(nextX - x, nextY - y);
    x = nextX;
    y = nextY;
  }
  return encoded;
}

const round = (n: number) => Math.round(n * 100) / 100;
