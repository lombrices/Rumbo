"use client";

import { select } from "d3-selection";
import "d3-transition";
import { zoom, type ZoomBehavior, zoomIdentity, type ZoomTransform } from "d3-zoom";
import { memo, type MouseEvent, useEffect, useRef, useState } from "react";
import type { GameMap, MapCountry } from "@/lib/map";
import styles from "./interactive-map.module.css";

export type CountryState =
  | "selected"
  | "correct"
  | "wrong"
  | "unseen"
  | `level-${number}`;

interface InteractiveMapProps {
  map: GameMap;
  /** Descripción del mapa para lectores de pantalla. */
  label: string;
  /** Color de cada país por ISO alpha-3. Debe ser estable: si cambia, se redibuja todo. */
  states: Record<string, CountryState>;
  onSelect: (isoAlpha3: string) => void;
  /** Países con borde de repaso. Debe ser estable, como `states`. */
  dueIds?: ReadonlySet<string>;
  /** País con el borde marcado, sin perder su color. */
  outlinedId?: string | null;
  /** Al cambiar, el mapa vuelve a verse completo. */
  resetKey?: string;
  /** El mapa se mueve hasta este país. */
  focusId?: string | null;
  /** No se puede tocar ningún país. */
  locked?: boolean;
  marker?: MarkerSize;
}

interface MarkerSize {
  /** Un país más chico que esto en pantalla lleva un círculo para poder verlo y tocarlo. */
  belowPx: number;
  radiusPx: number;
}

const MAX_ZOOM = 16;
const DEFAULT_MARKER: MarkerSize = { belowPx: 20, radiusPx: 7 };
/**
 * Radio en que un toque cuenta para un círculo. En el mar es más grande que el
 * dibujo, por los dedos; sobre otro país, solo el círculo, para no taparlo.
 */
const TOUCH_RADIUS_PX = 14;
/** Tamaño en pantalla con que se muestra la respuesta correcta tras un error. */
const REVEAL_PX = 70;
const REVEAL_MAX_ZOOM = 6;

/** Mapa que se puede acercar y mover, con países que se tocan y se pintan según su estado. */
export function InteractiveMap({
  map,
  label,
  states,
  onSelect,
  dueIds,
  outlinedId = null,
  resetKey,
  focusId = null,
  locked = false,
  marker = DEFAULT_MARKER,
}: InteractiveMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  // Píxeles por unidad del mapa sin zoom; 0 hasta medir el espacio disponible.
  const [fit, setFit] = useState(0);
  const { width, height } = map;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      setFit(Math.min(box.width / width, box.height / height));
    });
    observer.observe(svg);

    const behavior = zoom<SVGSVGElement, unknown>()
      .extent([[0, 0], [width, height]])
      .translateExtent([[-width * 0.05, -height * 0.05], [width * 1.05, height * 1.05]])
      .scaleExtent([1, MAX_ZOOM])
      // Un toque con el dedo casi nunca queda perfectamente quieto.
      .clickDistance(6)
      .tapDistance(12)
      .on("zoom", (event: { transform: ZoomTransform }) => setTransform(event.transform));
    const selection = select(svg);
    selection.call(behavior).on("dblclick.zoom", null);
    zoomRef.current = behavior;
    return () => {
      observer.disconnect();
      selection.on(".zoom", null);
    };
  }, [width, height]);

  function animate(move: (behavior: ZoomBehavior<SVGSVGElement, unknown>, svg: AnimatedSvg) => void) {
    if (!svgRef.current || !zoomRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    move(zoomRef.current, select(svgRef.current).transition().duration(reduced ? 0 : 450));
  }

  useEffect(() => {
    animate((behavior, svg) => behavior.transform(svg, zoomIdentity));
  }, [resetKey]);

  // El país puede ser chico o estar fuera de la vista.
  useEffect(() => {
    const country = map.countries.find((c) => c.isoAlpha3 === focusId);
    if (!country || !fit) return;
    const k = clamp(REVEAL_PX / (Math.max(country.size, 1) * fit), 1, REVEAL_MAX_ZOOM);
    animate((behavior, svg) =>
      behavior.transform(
        svg,
        zoomIdentity.translate(width / 2, height / 2).scale(k).translate(-country.x, -country.y),
      ),
    );
    // Solo al cambiar de país: cambiar el tamaño de la ventana no debe mover el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  /** Píxeles por unidad del mapa con el zoom actual. */
  const scale = fit * transform.k;
  const markers = scale > 0 ? map.countries.filter((c) => c.size * scale < marker.belowPx) : [];
  const outlined = map.countries.find((c) => c.isoAlpha3 === outlinedId);

  function onClick(event: MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (locked || !matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const [x, y] = transform.invert([point.x, point.y]);
    const target = event.target as SVGElement;
    const onLand = target instanceof SVGPathElement && target.dataset.country !== undefined;
    const radius = (onLand ? marker.radiusPx + 1 : TOUCH_RADIUS_PX) / scale;
    const id = nearest(markers, x, y, radius)?.isoAlpha3 ?? target.dataset.country;
    if (id) onSelect(id);
  }

  return (
    <div className={styles.map}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className={`${styles.canvas} ${locked ? styles.canvasLocked : ""}`}
        role="img"
        aria-label={label}
        onClick={onClick}
      >
        {/* Sin medir no se dibuja: así las formas no viajan dos veces (HTML y datos). */}
        {fit > 0 && (
          <g transform={transform.toString()}>
            <Shapes map={map} states={states} dueIds={dueIds} />
            {outlined && <path d={outlined.path} className={styles.outline} />}
            {markers.map((c) => (
              <circle
                key={c.isoAlpha3}
                cx={c.x}
                cy={c.y}
                r={marker.radiusPx / scale}
                className={styles.marker}
                data-country={c.isoAlpha3}
                data-state={states[c.isoAlpha3]}
                data-due={dueIds?.has(c.isoAlpha3) || undefined}
              />
            ))}
            {outlined && markers.includes(outlined) && (
              <circle
                cx={outlined.x}
                cy={outlined.y}
                r={(marker.radiusPx + 2) / scale}
                className={styles.outline}
              />
            )}
          </g>
        )}
      </svg>
      <div className={styles.zoom}>
        <button
          type="button"
          aria-label="Acercar"
          disabled={transform.k >= MAX_ZOOM}
          onClick={() => animate((behavior, svg) => behavior.scaleBy(svg, 2))}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Alejar"
          disabled={transform.k <= 1}
          onClick={() => animate((behavior, svg) => behavior.scaleBy(svg, 0.5))}
        >
          −
        </button>
      </div>
    </div>
  );
}

type AnimatedSvg = Parameters<ZoomBehavior<SVGSVGElement, unknown>["transform"]>[0];

/** Las formas no dependen del zoom: se memorizan para que moverse sea fluido. */
const Shapes = memo(function Shapes({
  map,
  states,
  dueIds,
}: {
  map: GameMap;
  states: Record<string, CountryState>;
  dueIds?: ReadonlySet<string>;
}) {
  return (
    <>
      <path d={map.backdrop} className={styles.backdrop} />
      {map.countries.map((c) => (
        <path
          key={c.isoAlpha3}
          d={c.path}
          className={styles.country}
          data-country={c.isoAlpha3}
          data-state={states[c.isoAlpha3]}
        />
      ))}
      {map.countries
        .filter((c) => dueIds?.has(c.isoAlpha3))
        .map((c) => (
          <path key={c.isoAlpha3} d={c.path} className={styles.due} />
        ))}
    </>
  );
});

function nearest(countries: MapCountry[], x: number, y: number, radius: number) {
  let best: MapCountry | undefined;
  let bestDistance = radius;
  for (const c of countries) {
    const distance = Math.hypot(c.x - x, c.y - y);
    if (distance <= bestDistance) {
      best = c;
      bestDistance = distance;
    }
  }
  return best;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
