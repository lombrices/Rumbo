/** Color de un país o de la tierra que no se juega. */
export type GlobeTone =
  // El avance del jugador
  | "unknown"
  | "known"
  | "mastered"
  // Una lección
  | "playable"
  | "selected"
  | "right"
  | "wrong"
  | "outside";

// Los mismos colores de globals.css.
export const INK = "#17123d";
export const YELLOW = "#ffd21f";
export const CORAL = "#ff6a45";
export const BORDER = "#1c3fc4";

/** `outline` es el ancho del borde oscuro de los países que se destacan. */
export const TONES: Record<GlobeTone, { fill: string; outline?: number }> = {
  unknown: { fill: "#8eacff" },
  known: { fill: "#ffffff" },
  mastered: { fill: YELLOW },
  playable: { fill: "#ffffff" },
  selected: { fill: "#c9ffe0", outline: 3 },
  right: { fill: YELLOW, outline: 2 },
  wrong: { fill: CORAL, outline: 2 },
  outside: { fill: "#5b82f2" },
};
