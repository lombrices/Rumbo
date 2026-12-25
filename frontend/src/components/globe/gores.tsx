"use client";

import { memo, type MouseEvent, useId, useMemo } from "react";
import { buildGores, goreOutline, type GorePart, GORES, placeOnGores } from "./build-gores";
import { centerOf, type GlobeCountry, type GlobeGeometry, sizeOf } from "./geometry";
import { GlobeError } from "./globe-error";
import styles from "./gores.module.css";
import { BORDER, CORAL, type GlobeTone, INK, TONES } from "./palette";
import { useGlobeGeometry } from "./use-globe-geometry";

interface GoresProps {
  /** Descripción del mapa para lectores de pantalla. */
  label: string;
  countries: GlobeCountry[];
  /** Color de cada país por ISO alpha-3; los que faltan usan `countryTone`. */
  tones: Record<string, GlobeTone>;
  countryTone: GlobeTone;
  /** Color de la tierra que no es de `countries`. */
  landTone: GlobeTone;
  /** Países con borde de repaso. */
  dueIds: ReadonlySet<string>;
  /** País con el borde marcado, sin perder su color. */
  outlinedId: string | null;
  /** País bajo el cursor, o `null` si no hay ninguno. */
  onHover: (isoAlpha3: string | null) => void;
  /** Tocaron un país, o el mar (`null`). */
  onSelect: (isoAlpha3: string | null) => void;
  /** Dibuja los países: en `false` solo se ven los gajos vacíos. */
  ready: boolean;
}

const OUTLINES = Array.from({ length: GORES.count }, (_, gore) => goreOutline(gore));

/** El mundo desplegado: el globo completo a la vista, cortado en gajos. */
export function Gores({ label, ready, outlinedId, onHover, onSelect, ...land }: GoresProps) {
  const { geometry, failed, retry } = useGlobeGeometry();
  const clipId = useId();
  const gores = useMemo(() => (ready && geometry ? buildGores(geometry) : null), [ready, geometry]);
  const outlined = land.countries.find((c) => c.isoAlpha3 === outlinedId);

  return (
    <>
      <svg
        className={styles.gores}
        viewBox={`0 0 ${GORES.count * GORES.width} ${GORES.height}`}
        role="img"
        aria-label={label}
        onPointerMove={(event) => onHover(countryUnder(event))}
        onPointerLeave={() => onHover(null)}
        onClick={(event) => onSelect(countryUnder(event))}
      >
        {OUTLINES.map((path, gore) => (
          <g key={gore}>
            <clipPath id={`${clipId}-${gore}`}>
              <path d={path} />
            </clipPath>
            <path d={path} fill={gore % 2 ? "#2f5ff0" : "#2454ea"} />
          </g>
        ))}
        {gores && geometry && (
          <>
            <Land {...land} gores={gores} geometry={geometry} clipId={clipId} />
            {outlined && <Outline country={outlined} gores={gores} geometry={geometry} clipId={clipId} />}
          </>
        )}
      </svg>
      {failed && <GlobeError onRetry={retry} />}
    </>
  );
}

const countryUnder = (event: MouseEvent) => (event.target as SVGElement).dataset.country ?? null;

interface LandProps
  extends Pick<GoresProps, "countries" | "tones" | "countryTone" | "landTone" | "dueIds"> {
  gores: GorePart[][];
  geometry: GlobeGeometry;
  clipId: string;
}

/** Todos los países. Son cientos de trazos: no se repasan cuando solo cambia el país señalado. */
const Land = memo(function Land({
  countries,
  tones,
  countryTone,
  landTone,
  dueIds,
  gores,
  geometry,
  clipId,
}: LandProps) {
  const countryByShape = new Map(countries.map((c) => [c.mapShapeId, c]));
  const styleOf = (country: GlobeCountry | undefined) => {
    const tone = country ? (tones[country.isoAlpha3] ?? countryTone) : landTone;
    const isDue = country !== undefined && dueIds.has(country.isoAlpha3);
    return {
      fill: TONES[tone].fill,
      stroke: isDue ? CORAL : BORDER,
      strokeWidth: isDue ? 1.8 : 0.8,
    };
  };
  return (
    <>
      {gores.map((parts, gore) => (
        <g key={gore} clipPath={`url(#${clipId}-${gore})`} strokeLinejoin="round">
          {parts
            .map(({ shapeId, path }) => {
              const country = countryByShape.get(shapeId);
              return { shapeId, path, id: country?.isoAlpha3, ...styleOf(country) };
            })
            // El borde de repaso va al final, para que el vecino no lo tape.
            .sort((a, b) => a.strokeWidth - b.strokeWidth)
            .map(({ shapeId, path, id, ...style }) => (
              <path key={shapeId} d={path} data-country={id} {...style} />
            ))}
        </g>
      ))}
      {countries
        .filter((country) => isTiny(geometry, country))
        .map((country) => {
          const { x, y } = placeOnGores(centerOf(geometry, country));
          return (
            <g key={country.isoAlpha3}>
              <circle cx={x} cy={y} r={3.4} {...styleOf(country)} />
              <circle cx={x} cy={y} r={9} fill="transparent" data-country={country.isoAlpha3} />
            </g>
          );
        })}
    </>
  );
});

interface OutlineProps extends Pick<LandProps, "gores" | "geometry" | "clipId"> {
  country: GlobeCountry;
}

/** El borde del país señalado, encima de todos. */
function Outline({ country, gores, geometry, clipId }: OutlineProps) {
  const style = { fill: "none", stroke: INK, strokeWidth: 3.5, pointerEvents: "none" } as const;
  if (isTiny(geometry, country)) {
    const { x, y } = placeOnGores(centerOf(geometry, country));
    return <circle cx={x} cy={y} r={7} {...style} />;
  }
  return gores.map((parts, gore) => {
    const part = parts.find((p) => p.shapeId === country.mapShapeId);
    if (!part) return null;
    return (
      <g key={gore} clipPath={`url(#${clipId}-${gore})`}>
        <path d={part.path} strokeLinejoin="round" {...style} />
      </g>
    );
  });
}

/** Mide menos de 2 grados: se dibuja como un punto. */
const isTiny = (geometry: GlobeGeometry, country: GlobeCountry) => sizeOf(geometry, country) < 2;
