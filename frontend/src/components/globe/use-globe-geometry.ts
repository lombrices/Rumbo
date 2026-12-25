import { useCallback, useEffect, useState } from "react";
import { type GlobeShapes, SHAPES_URL } from "@/lib/globe/shapes";
import { decodeShapes, type GlobeGeometry } from "./geometry";

// Se descarga una sola vez y sirve para todos los globos.
let loaded: GlobeGeometry | null = null;
let request: Promise<GlobeGeometry> | null = null;

function load(): Promise<GlobeGeometry> {
  request ??= fetch(SHAPES_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`${SHAPES_URL} respondió ${response.status}`);
      return response.json() as Promise<GlobeShapes>;
    })
    .then((shapes) => (loaded = decodeShapes(shapes)))
    .catch((error: unknown) => {
      request = null;
      throw error;
    });
  return request;
}

/** Las formas de los países, o `null` mientras llegan. */
export function useGlobeGeometry() {
  const [geometry, setGeometry] = useState(loaded);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (result) => active && setGeometry(result),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { geometry, failed, retry };
}
