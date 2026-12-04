/**
 * Hasard déterministe pour les visuels génératifs : la même graine donne toujours le même dessin.
 * Ce n'est PAS un générateur cryptographique (voir lib/melange.ts pour cela).
 */

/** Empreinte FNV-1a 32 bits d'une chaîne, entier non signé. */
export function empreinte32(texte: string): number {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Générateur mulberry32 : renvoie des nombres dans [0, 1[.
 * L'addition doit « boucler » sur 32 bits signés : Math.imul(x, 1) le fait explicitement,
 * là où Math.trunc ne bouclerait pas et changerait toute la suite.
 */
export function mulberry32(graine: number): () => number {
  let a = graine;
  return () => {
    a = Math.imul(a + 0x6d2b79f5, 1);
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
