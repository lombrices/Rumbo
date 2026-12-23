"use client";

import { select } from "d3-selection";
import "d3-transition";
import { zoom, type ZoomBehavior, zoomIdentity, type ZoomTransform } from "d3-zoom";
import { memo, type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import type { ContinentMap, MapCountry } from "@/lib/map";
import styles from "./mapa.module.css";

interface WorldMapProps {
  map: ContinentMap;
  /** Cambia con cada pregunta: el mapa vuelve al continente completo. */
  turnKey: string;
  selectedId: string | null;
  /** Respuesta ya dada: pinta el acierto o el error y bloquea el mapa. */
  answer: { chosenId: string; correctId: string } | null;
  onSelect: (isoAlpha3: string) => void;
}

const MAX_ZOOM = 16;
/** Un país más chico que esto en pantalla lleva un círculo para poder verlo y tocarlo. */
const MARKER_BELOW_PX = 20;
const MARKER_RADIUS_PX = 7;
/**
 * Radio en que un toque cuenta para un círculo. En el mar es más grande que el
 * dibujo, por los dedos; sobre otro país, solo el círculo, para no taparlo.
 */
const TOUCH_RADIUS_PX = 14;
const TOUCH_RADIUS_ON_LAND_PX = MARKER_RADIUS_PX + 1;
/** Tamaño en pantalla con que se muestra la respuesta correcta tras un error. */
const REVEAL_PX = 70;
const REVEAL_MAX_ZOOM = 6;

type CountryState = "selected" | "correct" | "wrong";

export function WorldMap({ map, turnKey, selectedId, answer, onSelect }: WorldMapProps) {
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

  // Pregunta nueva: de vuelta al continente completo.
  useEffect(() => {
    animate((behavior, svg) => behavior.transform(svg, zoomIdentity));
  }, [turnKey]);

  // Error: el mapa va al país correcto, que puede ser chico o estar fuera de la vista.
  const missedId = answer && answer.chosenId !== answer.correctId ? answer.correctId : null;
  useEffect(() => {
    const country = map.countries.find((c) => c.isoAlpha3 === missedId);
    if (!country || !fit) return;
    const k = clamp(REVEAL_PX / (Math.max(country.size, 1) * fit), 1, REVEAL_MAX_ZOOM);
    animate((behavior, svg) =>
      behavior.transform(
        svg,
        zoomIdentity.translate(width / 2, height / 2).scale(k).translate(-country.x, -country.y),
      ),
    );
    // Solo al fallar: cambiar el tamaño de la ventana no debe mover el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missedId]);

  const states = useMemo(() => {
    const result: Record<string, CountryState> = {};
    if (answer) {
      result[answer.chosenId] = "wrong";
      result[answer.correctId] = "correct";
    } else if (selectedId) {
      result[selectedId] = "selected";
    }
    return result;
  }, [answer, selectedId]);

  /** Píxeles por unidad del mapa con el zoom actual. */
  const scale = fit * transform.k;
  const markers = scale > 0 ? map.countries.filter((c) => c.size * scale < MARKER_BELOW_PX) : [];

  function onClick(event: MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (answer || !matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const [x, y] = transform.invert([point.x, point.y]);
    const target = event.target as SVGElement;
    const onLand = target instanceof SVGPathElement && target.dataset.country !== undefined;
    const radius = (onLand ? TOUCH_RADIUS_ON_LAND_PX : TOUCH_RADIUS_PX) / scale;
    const id = nearest(markers, x, y, radius)?.isoAlpha3 ?? target.dataset.country;
    if (id) onSelect(id);
  }

  return (
    <div className={styles.map}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className={`${styles.canvas} ${answer ? styles.canvasLocked : ""}`}
        role="img"
        aria-label="Mapa del continente"
        onClick={onClick}
      >
        {/* Sin medir no se dibuja: así las formas no viajan dos veces (HTML y datos). */}
        {fit > 0 && (
          <g transform={transform.toString()}>
            <Shapes map={map} states={states} />
            {markers.map((c) => (
              <circle
                key={c.isoAlpha3}
                cx={c.x}
                cy={c.y}
                r={MARKER_RADIUS_PX / scale}
                className={styles.marker}
                data-country={c.isoAlpha3}
                data-state={states[c.isoAlpha3]}
              />
            ))}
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
}: {
  map: ContinentMap;
  states: Record<string, CountryState>;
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
