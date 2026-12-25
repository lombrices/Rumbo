"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { SHAPES_URL } from "@/lib/globe/shapes";
import { GlobeEngine, type GlobeMemory, type GlobeTarget, type ZoomLimits } from "./engine";
import type { GlobeCountry } from "./geometry";
import { GlobeError } from "./globe-error";
import styles from "./globe.module.css";
import type { GlobeRoute } from "./painter";
import type { GlobeTone } from "./palette";
import { useGlobeGeometry } from "./use-globe-geometry";

export interface GlobeProps {
  /** Descripción del globo para lectores de pantalla. */
  label: string;
  countries: GlobeCountry[];
  /** Color de cada país por ISO alpha-3; los que faltan usan `countryTone`. */
  tones?: Record<string, GlobeTone>;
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
  /** Adónde mira. El globo vuela hasta allá cada vez que cambia `targetKey`. */
  target: GlobeTarget;
  targetKey: string;
  /** Sin esto se puede girar el globo, pero no tocar países. */
  onSelect?: (isoAlpha3: string) => void;
  /** Giraron el globo a mano; recibe el país que quedó más al centro. */
  onTurn?: (isoAlpha3: string) => void;
  /** Está en una página que se desplaza: la rueda y el dedo hacia arriba o abajo mueven la página. */
  inPage?: boolean;
  /** Muestra los botones para acercar y alejar. */
  zoomButtons?: boolean;
}

/**
 * Globo terráqueo que se gira y se acerca, con países que se pintan y se tocan.
 *
 * Quien lo usa es una grilla con un área llamada `globe`: ahí queda el globo.
 * El dibujo cubre la grilla completa, por debajo del resto, para que al acercarse
 * el mar llegue hasta los bordes.
 */
export function Globe({
  label,
  countries,
  tones = {},
  countryTone,
  landTone,
  dueIds,
  outlinedId,
  routes,
  flagId,
  target,
  targetKey,
  onSelect,
  onTurn,
  inPage = false,
  zoomButtons = false,
}: GlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GlobeEngine>(null);
  const memoryRef = useRef<GlobeMemory>({ camera: null, target: null });
  const lastTargetRef = useRef<string>(null);
  const { geometry, failed, retry } = useGlobeGeometry();
  const [limits, setLimits] = useState<ZoomLimits>({ canZoomIn: true, canZoomOut: false });

  // Se pide junto con la página, sin esperar al código.
  preload(SHAPES_URL, { as: "fetch", crossOrigin: "anonymous" });

  useEffect(() => {
    const engine = new GlobeEngine(
      { canvas: canvasRef.current!, window: windowRef.current!, spot: spotRef.current! },
      memoryRef.current,
      setLimits,
    );
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);

  useEffect(() => {
    engineRef.current?.setScene(
      { countries, tones, countryTone, landTone, dueIds, outlinedId, routes, flagId },
      { onSelect, onTurn },
      inPage,
    );
  });

  useEffect(() => {
    if (geometry) engineRef.current?.setGeometry(geometry);
  }, [geometry]);

  useEffect(() => {
    // Al volver a la página, el globo sigue donde lo dejaron.
    if (lastTargetRef.current === targetKey) return;
    lastTargetRef.current = targetKey;
    engineRef.current?.flyTo(target);
  }, [target, targetKey]);

  return (
    <>
      <div ref={windowRef} className={styles.window}>
        <div ref={spotRef} className={styles.spot} data-ready={geometry ? "" : undefined} />
      </div>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        data-ready={geometry ? "" : undefined}
        data-in-page={inPage ? "" : undefined}
        role="application"
        aria-label={`${label} Se gira con las flechas y se acerca con más y menos${
          onSelect ? "; Enter elige el país del centro" : ""
        }.`}
        tabIndex={0}
      />
      <span className={styles.crosshair} aria-hidden="true" />
      {failed && <GlobeError onRetry={retry} />}
      {zoomButtons && (
        <div className={styles.zoom}>
          <button
            type="button"
            aria-label="Acercar"
            disabled={!limits.canZoomIn}
            onClick={() => engineRef.current?.zoomBy(2)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 3V17M3 10H17" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Alejar"
            disabled={!limits.canZoomOut}
            onClick={() => engineRef.current?.zoomBy(0.5)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 10H17" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
