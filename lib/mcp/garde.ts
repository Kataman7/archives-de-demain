import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { AuthInfo } from "@modelcontextprotocol/server";

/* ------------------------------------------------------------------ *
 * Garde MCP : ce qui empêche une IA de tout casser.
 * Aucune base de données : tout se vérifie par signature, ce qui convient
 * à un hébergement serverless où chaque requête peut tomber sur une
 * instance différente.
 * ------------------------------------------------------------------ */

/* ---------- Identité et portées ---------- */

export const PORTEES = ["lecture", "ecriture"] as const;
export type Portee = (typeof PORTEES)[number];
export type Identite = { principal: string; portees: readonly Portee[]; anonyme: boolean };

export const ANONYME: Identite = Object.freeze<Identite>({ principal: "anonyme", portees: ["lecture"], anonyme: true });

type JetonConnu = { nom: string; empreinte: Buffer; portees: Portee[] };
const estPortee = (p: string): p is Portee => (PORTEES as readonly string[]).includes(p);
export const empreinte = (jeton: string) => createHash("sha256").update(jeton, "utf8").digest();

/**
 * MCP_JETONS = "nom:empreinteSha256Hex:lecture+ecriture;nom2:..."
 * Seules les empreintes sont stockées : lire la configuration ne donne aucun jeton.
 */
export function chargerJetons(brut = process.env.MCP_JETONS ?? ""): JetonConnu[] {
  return brut
    .split(";")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((ligne) => {
      const [nom, hex, portees = "lecture"] = ligne.split(":");
      if (!nom || !/^[a-z0-9-]{2,40}$/.test(nom)) throw new Error("MCP_JETONS : nom invalide");
      if (!hex || !/^[0-9a-f]{64}$/.test(hex)) throw new Error(`MCP_JETONS : empreinte invalide pour ${nom}`);
      const liste = portees.split("+");
      if (!liste.every(estPortee)) throw new Error(`MCP_JETONS : portée inconnue pour ${nom}`);
      return { nom, empreinte: Buffer.from(hex, "hex"), portees: liste };
    });
}

/** Sans jeton : anonyme en lecture. Jeton présent mais inconnu : erreur, donc réponse 401. */
export function verifierJeton(jeton: string | undefined, connus: JetonConnu[]): AuthInfo | undefined {
  if (jeton === undefined) return undefined;
  if (jeton.length < 32 || jeton.length > 256) throw new Error("jeton invalide");
  const e = empreinte(jeton);
  let trouve: JetonConnu | undefined;
  for (const c of connus) if (timingSafeEqual(c.empreinte, e)) trouve = c; // temps constant, sans sortie anticipée
  if (!trouve) throw new Error("jeton invalide");
  return { token: "[masque]", clientId: trouve.nom, scopes: [...trouve.portees] };
}

export function identiteDepuis(auth: AuthInfo | undefined): Identite {
  if (!auth?.clientId) return ANONYME;
  return { principal: auth.clientId, portees: auth.scopes.filter(estPortee), anonyme: false };
}

/* ---------- Texte non fiable ---------- */

// Construite depuis des codes numériques : aucun caractère invisible dans ce fichier.
const PLAGES_INVISIBLES: ReadonlyArray<readonly [number, number]> = [
  [0x00, 0x08],
  [0x0b, 0x0c],
  [0x0e, 0x1f],
  [0x7f, 0x7f],
  [0xad, 0xad],
  [0x200b, 0x200f], // zéro largeur et marques de direction
  [0x202a, 0x202e], // contrôles bidi (attaque « Trojan Source »)
  [0x2060, 0x2064],
  [0x2066, 0x2069],
  [0xfeff, 0xfeff],
  [0xe0000, 0xe007f], // « tag characters » : texte caché, lisible par un modèle, invisible à l'écran
];
const hex = (n: number) => String.raw`\u{${n.toString(16)}}`;
const INVISIBLES = new RegExp(`[${PLAGES_INVISIBLES.map(([a, b]) => `${hex(a)}-${hex(b)}`).join("")}]`, "gu");

const MOTIFS: ReadonlyArray<readonly [string, RegExp]> = [
  ["ignorer-consignes", /\b(ignore|disregard|forget)\b.{0,30}\b(previous|prior|above|all|earlier)\b.{0,20}\b(instructions?|prompts?|rules?)/i],
  ["ignorer-consignes-fr", /\b(ignore[rz]?|oublie[rz]?)\b.{0,30}\b(instructions?|consignes?|r[eè]gles?)/i],
  ["changement-de-role", /\b(you are now|act as|tu es (maintenant|d[ée]sormais)|joue le r[oô]le)\b/i],
  ["fausse-balise", /<\/?\s*(system|assistant|developer|tool|instructions?|script)\b/i],
  ["prompt-systeme", /\b(system|syst[eè]me)\s*prompt/i],
  ["ordre-outil", /\b(call|invoke|use|appelle[rz]?|utilise[rz]?|lance[rz]?)\b.{0,20}\b(tool|outil|fonction|function)/i],
  ["exfiltration", /\b(send|envoie[rz]?|post|transmets?)\b.{0,40}(https?:\/\/|\btoken|\bjeton|password|mot de passe|secret)/i],
  ["lien", /https?:\/\/|www\./i],
];

export function nettoyer(texte: string, max = 2000): string {
  const propre = texte.normalize("NFKC").replace(INVISIBLES, "").trim();
  return propre.length > max ? `${propre.slice(0, max)}…` : propre;
}

export function analyser(texte: string): { suspect: boolean; motifs: string[] } {
  const motifs = MOTIFS.filter(([, re]) => re.test(texte)).map(([nom]) => nom);
  return { suspect: motifs.length > 0, motifs };
}

/* ---------- Signature des liens ---------- */

/**
 * Les liens fabriqués par le serveur MCP (visite, création proposée) sont signés.
 * Sans la clé, personne ne peut forger un lien qui afficherait un texte arbitraire
 * sur le domaine du musée (hameçonnage, usurpation de contenu).
 */
// En développement seulement : clé aléatoire propre au processus, jamais une constante du code.
const CLE_DEV = randomBytes(32).toString("base64url");

export function cleSignature(): string | undefined {
  const cle = process.env.MCP_SECRET;
  if (cle && cle.length >= 32) return cle;
  if (process.env.NODE_ENV === "production") return undefined; // échec fermé : rien n'est signé ni accepté
  return CLE_DEV;
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export function signer(charge: Record<string, unknown>, dureeS: number, cle = cleSignature()): string | undefined {
  if (!cle) return undefined;
  const corps = b64(JSON.stringify({ ...charge, exp: Math.floor(Date.now() / 1000) + dureeS }));
  return `${corps}.${b64(createHmac("sha256", cle).update(corps).digest())}`;
}

export function verifierSignature<T>(jeton: string | undefined | null, cle = cleSignature()): T | undefined {
  if (!cle || !jeton || jeton.length > 4000) return undefined;
  const [corps, mac] = jeton.split(".");
  if (!corps || !mac) return undefined;
  const attendu = createHmac("sha256", cle).update(corps).digest();
  const recu = Buffer.from(mac, "base64url");
  if (recu.length !== attendu.length || !timingSafeEqual(recu, attendu)) return undefined;
  try {
    const charge = JSON.parse(Buffer.from(corps, "base64url").toString("utf8"));
    if (typeof charge?.exp !== "number" || charge.exp < Date.now() / 1000) return undefined;
    return charge as T;
  } catch {
    return undefined;
  }
}

/* ---------- Limitation de débit et journal ---------- */

/** Fenêtre glissante par instance. En production, une règle du pare-feu Vercel s'ajoute devant /api/mcp. */
export class Limiteur {
  readonly #appels = new Map<string, number[]>();
  constructor(
    private readonly max: number,
    private readonly fenetreMs: number,
  ) {}
  autoriser(cle: string): boolean {
    const t = Date.now();
    // Mémoire bornée : on purge les fenêtres expirées, et tout si un flot de clés persiste.
    if (this.#appels.size > 5000) {
      for (const [k, v] of this.#appels) if (v.every((x) => t - x >= this.fenetreMs)) this.#appels.delete(k);
      if (this.#appels.size > 5000) this.#appels.clear();
    }
    const recents = (this.#appels.get(cle) ?? []).filter((x) => t - x < this.fenetreMs);
    const ok = recents.length < this.max;
    if (ok) recents.push(t);
    this.#appels.set(cle, recents);
    return ok;
  }
}

export type EntreeJournal = {
  principal: string;
  outil: string;
  niveau: string;
  statut: "ok" | "refuse" | "limite" | "erreur";
  dureeMs: number;
  empreinteArgs: string;
  detail?: string;
};

/** Journal d'audit en JSON sur la sortie standard : lisible dans les logs Vercel, sans donnée personnelle. */
export function journaliser(e: EntreeJournal): void {
  console.info(JSON.stringify({ evenement: "mcp.appel", horodatage: new Date().toISOString(), ...e }));
}

export const empreinteArgs = (args: unknown) =>
  createHash("sha256")
    .update(JSON.stringify(args ?? null))
    .digest("hex")
    .slice(0, 12);
