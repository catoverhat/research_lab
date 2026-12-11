/** Lowercase without accents, to search or compare names regardless of both. */
export const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
