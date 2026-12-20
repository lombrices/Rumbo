/** Devuelve un número en [0, 1), como Math.random. Se inyecta para poder testear. */
export type Random = () => number;

/** Fisher-Yates sobre una copia. */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
