import { guide, indexDePiece, type Piece, pieceById, pieces } from "./museum";

/**
 * Navigation entre les vitrines par l'ancre de l'URL :
 * - `#piece-webb` ouvre une pièce du catalogue (parcours libre) ;
 * - `#etape-1` à `#etape-3` suivent la visite guidée ;
 * - `#transmission` clôt la visite.
 * Logique pure, sans React : testable seule et partagée par la vitrine.
 */

export const FIN_DE_VISITE = "#transmission";

export type Route = { piece: Piece; index: number; voyage: boolean } | { exit: true } | null;

/** Nombre d'étapes du parcours en cours. */
export const longueurParcours = (voyage: boolean) => (voyage ? guide.length : pieces.length);

/** Lit une ancre et renvoie la vitrine à ouvrir, la fin de visite, ou null si l'ancre est inconnue. */
export function lireAncre(ancre: string): Route {
  if (ancre === FIN_DE_VISITE) return { exit: true };
  const etape = /^#etape-([1-9]\d*)$/.exec(ancre);
  if (etape) {
    const index = Number(etape[1]) - 1;
    if (index >= guide.length) return null;
    const piece = pieceById(guide[index]);
    return piece ? { piece, index, voyage: true } : null;
  }
  const m = /^#piece-([\w-]+)$/.exec(ancre);
  const piece = m ? pieceById(m[1]) : undefined;
  return piece ? { piece, index: indexDePiece(piece), voyage: false } : null;
}

/** Ancre de la vitrine n° index du parcours. */
export const ancrePour = (index: number, voyage: boolean) =>
  voyage ? `#etape-${index + 1}` : `#piece-${pieces[index].id}`;

/** Ancre suivante : la vitrine d'après, ou la fin de visite après la dernière. */
export const ancreSuivante = (index: number, voyage: boolean) =>
  index >= longueurParcours(voyage) - 1 ? FIN_DE_VISITE : ancrePour(index + 1, voyage);

/** Ancre précédente, ou null sur la première vitrine. */
export const ancrePrecedente = (index: number, voyage: boolean) => (index > 0 ? ancrePour(index - 1, voyage) : null);
