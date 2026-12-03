import { type Piece, pieceById } from "@/lib/museum";
import { signer, verifierSignature } from "./garde";

/** Partagé par les tools MCP (qui fabriquent les liens) et les pages du site (qui les lisent). */

export function urlSite(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/* ---------- Visite composée par une IA ---------- */

export type ChargeVisite = { titre: string; ids: string[]; par: string };
const DUREE_VISITE_S = 7 * 24 * 3600;

export function lienVisite(charge: ChargeVisite): string | undefined {
  const v = signer(charge, DUREE_VISITE_S);
  return v ? `${urlSite()}/visite?v=${v}` : undefined;
}

export function lireVisite(v: string | undefined | null): { titre: string; etapes: Piece[]; par: string } | undefined {
  const charge = verifierSignature<ChargeVisite>(v);
  if (!charge || !Array.isArray(charge.ids)) return undefined;
  // Les identifiants sont revérifiés contre le catalogue : rien d'inconnu ne s'affiche.
  const etapes = charge.ids.map((id) => pieceById(String(id))).filter((p): p is Piece => p !== undefined);
  if (etapes.length === 0) return undefined;
  return { titre: String(charge.titre).slice(0, 80), etapes: etapes.slice(0, 12), par: String(charge.par).slice(0, 40) };
}

/* ---------- Création proposée pour la Réserve 2046 ---------- */

export type ChargeCreation = { titre: string; texte: string; par: string };
/** Une proposition non confirmée par un humain expire vite. */
export const DUREE_CREATION_S = 30 * 60;

export function lienCreation(charge: ChargeCreation): string | undefined {
  const c = signer(charge, DUREE_CREATION_S);
  return c ? `${urlSite()}/reserve/deposer?c=${c}` : undefined;
}

export function lireCreation(c: string | undefined | null): ChargeCreation | undefined {
  const charge = verifierSignature<ChargeCreation>(c);
  if (!charge || typeof charge.titre !== "string" || typeof charge.texte !== "string") return undefined;
  return { titre: charge.titre.slice(0, 60), texte: charge.texte.slice(0, 400), par: String(charge.par).slice(0, 40) };
}
