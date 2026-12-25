import { buildShapes } from "@/lib/globe/build-shapes";

/**
 * Formas de los países para el globo. Salen de world-atlas y no dependen de la
 * base de datos: se generan una vez, al compilar.
 */
export function GET() {
  return Response.json(buildShapes(), {
    // El navegador lo guarda un día y después lo renueva sin esperar.
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
