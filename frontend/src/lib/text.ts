/** Sin tildes ni mayúsculas, para que "peru" encuentre "Perú". */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
