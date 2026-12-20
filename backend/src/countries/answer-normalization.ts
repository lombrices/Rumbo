/**
 * Normaliza un texto para comparar respuestas: sin mayúsculas, tildes,
 * puntuación ni espacios repetidos. "Ciudad de México" y "ciudad de mexico"
 * quedan iguales; "Washington D. C." queda como "washington d c".
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();
}
