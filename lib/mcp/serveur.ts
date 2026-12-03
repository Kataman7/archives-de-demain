import type { CallToolResult, McpServer, ToolAnnotations } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { type Piece, pieceById, pieces, type RoomId, roomById, rooms } from "@/lib/museum";
import {
  analyser,
  chargerJetons,
  empreinteArgs,
  type Identite,
  identiteDepuis,
  journaliser,
  Limiteur,
  nettoyer,
  type Portee,
  verifierJeton,
} from "./garde";
import { DUREE_CREATION_S, lienCreation, lienVisite, urlSite } from "./liens";

/* ---------- Enveloppe commune à tous les tools ---------- */

/** lecture : consulte. action : agit sans rien modifier côté serveur. sensible : exige une décision humaine. */
type Niveau = "lecture" | "action" | "sensible";
type Reponse = { texte: string; donnees?: Record<string, unknown>; erreur?: boolean };

type Outil<S extends z.ZodObject> = {
  nom: string;
  titre: string;
  description: string;
  niveau: Niveau;
  portee: Portee;
  entree: S;
  executer(args: z.output<S>, identite: Identite): Promise<Reponse> | Reponse;
};

const outil = <S extends z.ZodObject>(o: Outil<S>) => o;

const annotations = (o: Outil<z.ZodObject>): ToolAnnotations => ({
  title: o.titre,
  readOnlyHint: o.niveau === "lecture",
  destructiveHint: false,
  idempotentHint: o.niveau === "lecture",
  openWorldHint: false,
});

const resultat = ({ texte, donnees, erreur }: Reponse): CallToolResult => ({
  content: [{ type: "text", text: texte }],
  ...(donnees ? { structuredContent: donnees } : {}),
  ...(erreur ? { isError: true } : {}),
});

const limiteurs: Record<Portee, Limiteur> = {
  lecture: new Limiteur(60, 60_000),
  ecriture: new Limiteur(10, 60_000),
};

function enregistrer(serveur: McpServer, o: Outil<z.ZodObject>) {
  serveur.registerTool(
    o.nom,
    { title: o.titre, description: o.description, inputSchema: o.entree, annotations: annotations(o) },
    async (args, ctx) => {
      const debut = performance.now();
      const identite = identiteDepuis(ctx.http?.authInfo);
      const tracer = (statut: "ok" | "refuse" | "limite" | "erreur", detail?: string) =>
        journaliser({
          principal: identite.principal,
          outil: o.nom,
          niveau: o.niveau,
          statut,
          detail,
          dureeMs: Math.round(performance.now() - debut),
          empreinteArgs: empreinteArgs(args),
        });

      if (!identite.portees.includes(o.portee)) {
        tracer("refuse", `portée ${o.portee} manquante`);
        return resultat({
          texte: `Refusé : « ${o.nom} » exige un jeton avec la portée « ${o.portee} » (voir MCP.md).`,
          erreur: true,
        });
      }
      // x-real-ip est écrit par la plateforme (Vercel) et non par le client ; hors plateforme, clé commune.
      const ip = ctx.http?.req?.headers.get("x-real-ip")?.trim();
      const cle = identite.anonyme ? `ip:${ip && ip.length <= 45 ? ip : "inconnue"}` : identite.principal;
      if (!limiteurs[o.portee].autoriser(`${cle}:${o.portee}`)) {
        tracer("limite");
        return resultat({ texte: "Trop de demandes : réessayez dans une minute.", erreur: true });
      }
      try {
        const r = await o.executer(args as never, identite);
        tracer(r.erreur ? "refuse" : "ok");
        return resultat(r);
      } catch (e) {
        // Jamais de trace technique renvoyée à l'IA : elle finirait dans un prompt.
        console.error("[mcp] erreur dans %s", o.nom, e);
        tracer("erreur");
        return resultat({ texte: "Le musée ne peut pas répondre pour le moment.", erreur: true });
      }
    },
  );
}

/* ---------- Le musée vu par une IA ---------- */

const ROOM_IDS = rooms.map((r) => r.id) as [RoomId, ...RoomId[]];
const lienPiece = (p: Piece) => `${urlSite()}/#piece-${p.id}`;
const sansAccents = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const nature = (p: Piece) => (p.fiction ? "création imaginée (fiction prospective)" : "archive réelle");
const resume = (p: Piece) => ({
  id: p.id,
  annee: p.year,
  titre: p.title,
  salle: roomById(p.room).name,
  imaginee: p.fiction,
  url: lienPiece(p),
});

/** Vocabulaire courant des visiteurs, pour relier un thème libre à une salle. */
const LEXIQUE: Record<RoomId, string> = {
  cosmos: "espace univers astronomie etoile galaxie planete mars lune fusee satellite telescope spatial",
  vivant: "sante medecine biologie genetique vaccin corps cerveau vie animal maladie",
  numerique: "informatique ordinateur internet intelligence artificielle ia code logiciel donnees reseau robot",
  matiere: "physique chimie energie materiau atome batterie fusion lumiere industrie",
  planete: "climat environnement ecologie eau ocean foret biodiversite nature pollution recyclage",
};

/** Mots entiers du musée (catalogue, salles, lexique) : seuls autorisés dans un titre de visite signé. */
const VOCABULAIRE = new Set(
  sansAccents(
    [
      ...pieces.map((p) => `${p.title} ${p.text} ${p.complement}`),
      ...rooms.map((r) => `${r.name} ${r.tagline} ${r.intro}`),
      ...Object.values(LEXIQUE),
    ].join(" "),
  )
    .split(/[^a-z0-9-]+/)
    .filter((m) => m.length >= 3),
);

const texteLibre = (max: number) => z.string().trim().min(1).max(max);

export const rechercherArchives = outil({
  nom: "rechercher_archives",
  titre: "Rechercher dans le musée",
  description:
    "Cherche des pièces du musée « Les Archives de demain » (réussites de l'humanité de 2006 à 2046) par mot clé, salle et période. " +
    "Renvoie identifiant, année, titre, salle et lien. Les pièces après 2026 sont des fictions prospectives : ne les présentez jamais comme des faits.",
  niveau: "lecture",
  portee: "lecture",
  entree: z
    .object({
      texte: texteLibre(60).optional().describe("Mot clé, par exemple « climat » ou « Webb »"),
      salle: z.enum(ROOM_IDS).optional().describe("cosmos, vivant, numerique, matiere ou planete"),
      de: z.number().int().min(2006).max(2046).optional().describe("Année de début"),
      a: z.number().int().min(2006).max(2046).optional().describe("Année de fin"),
      nature: z.enum(["toutes", "reelles", "imaginees"]).default("toutes"),
      limite: z.number().int().min(1).max(20).default(8),
    })
    .strict(),
  executer({ texte, salle, de, a, nature: n, limite }) {
    const mots = texte ? sansAccents(nettoyer(texte, 60)).split(/\s+/).filter((m) => m.length > 1) : [];
    const trouvees = pieces.filter(
      (p) =>
        (!salle || p.room === salle) &&
        (de === undefined || p.year >= de) &&
        (a === undefined || p.year <= a) &&
        (n === "toutes" || (n === "imaginees") === p.fiction) &&
        mots.every((m) => sansAccents(`${p.title} ${p.text} ${p.complement}`).includes(m)),
    );
    if (trouvees.length === 0) return { texte: "Aucune pièce ne correspond. Essayez un mot plus large ou une autre salle." };
    const liste = trouvees.slice(0, limite);
    return {
      texte:
        `${trouvees.length} pièce(s), ${liste.length} affichée(s) :\n` +
        liste.map((p) => `• ${p.id} · ${p.year} · ${p.title} · ${roomById(p.room).name}${p.fiction ? " · imaginée" : ""}`).join("\n"),
      donnees: { total: trouvees.length, resultats: liste.map(resume) },
    };
  },
});

export const lireVitrine = outil({
  nom: "lire_vitrine",
  titre: "Lire le cartel d'une vitrine",
  description:
    "Renvoie le cartel complet d'une pièce (texte, pourquoi c'est une réussite, source historique) et le lien qui ouvre sa vitrine animée sur le site. " +
    "Utilisez un identifiant obtenu avec rechercher_archives.",
  niveau: "lecture",
  portee: "lecture",
  entree: z.object({ id: z.string().regex(/^[a-z0-9-]{2,40}$/, "identifiant invalide, par exemple « webb »") }).strict(),
  executer({ id }) {
    const p = pieceById(id);
    if (!p) return { texte: `Aucune pièce « ${id} ». Utilisez rechercher_archives pour trouver un identifiant.`, erreur: true };
    const source = p.source ? `Source : ${p.source.label} (${p.source.href})` : "Pas de source : c'est une fiction.";
    return {
      texte: [
        `${p.title} (${p.year}), salle ${roomById(p.room).name}, ${nature(p)}.`,
        p.text,
        `${p.question} : ${p.complement}`,
        source,
        `Ouvrir la vitrine : ${lienPiece(p)}`,
      ].join("\n\n"),
      donnees: { ...resume(p), texte: p.text, complement: p.complement, source: p.source ?? null },
    };
  },
});

export const composerVisite = outil({
  nom: "composer_visite",
  titre: "Composer une visite guidée",
  description:
    "Compose un parcours sur mesure dans le musée (un thème, des salles, une durée) et renvoie un lien de visite à donner à l'utilisateur : " +
    "sur le site, il parcourt les vitrines dans l'ordre chronologique. Comptez environ 3 minutes par vitrine.",
  niveau: "action",
  portee: "lecture",
  entree: z
    .object({
      theme: texteLibre(60).optional().describe("Thème libre, par exemple « l'eau » ou « explorer l'espace »"),
      salles: z.array(z.enum(ROOM_IDS)).max(5).optional(),
      duree_minutes: z.number().int().min(5).max(45).default(15),
      inclure_futur: z.boolean().default(true).describe("Inclure les créations imaginées pour 2046"),
    })
    .strict(),
  executer({ theme, salles, duree_minutes, inclure_futur }, identite) {
    const propre = theme ? nettoyer(theme, 60) : undefined;
    if (propre && analyser(propre).suspect) return { texte: "Refusé : ce thème contient une consigne ou un lien.", erreur: true };
    const nombre = Math.max(2, Math.min(12, Math.round(duree_minutes / 3)));
    const candidates = pieces.filter((p) => (!salles?.length || salles.includes(p.room)) && (inclure_futur || !p.fiction));
    const mots = propre ? sansAccents(propre).split(/\s+/).filter((m) => m.length > 2) : [];
    // Une pièce qui cite le thème compte double ; sa salle entière compte si la salle en parle.
    const score = (p: Piece) => {
      const salle = roomById(p.room);
      const piece = sansAccents(`${p.title} ${p.text} ${p.complement}`);
      const decor = sansAccents(`${salle.name} ${salle.tagline} ${salle.intro} ${LEXIQUE[p.room]}`);
      return mots.reduce((s, m) => s + (piece.includes(m) ? 2 : 0) + (decor.includes(m) ? 1 : 0), 0);
    };
    const pertinentes = mots.length ? candidates.filter((p) => score(p) > 0).sort((x, y) => score(y) - score(x)) : [];
    // Pas assez de pièces sur le thème : on complète en répartissant sur toute la période.
    const pas = Math.max(1, Math.floor(candidates.length / nombre));
    const reparties = candidates.filter((_, i) => i % pas === 0);
    const choix = [...new Map([...pertinentes, ...reparties].map((p) => [p.id, p])).values()]
      .slice(0, nombre)
      .sort((x, y) => x.year - y.year);
    if (choix.length === 0) return { texte: "Aucune pièce ne correspond à ces critères.", erreur: true };

    // Le titre affiché sur le domaine du musée ne garde que des mots que le musée connaît :
    // impossible d'obtenir une page signée qui afficherait un message arbitraire.
    const connus = (propre ?? "")
      .split(/\s+/)
      .filter((m) => /^[\p{L}'’-]{3,20}$/u.test(m) && VOCABULAIRE.has(sansAccents(m.replace(/^\p{L}['’]/u, ""))))
      .slice(0, 4);
    const titre = connus.length ? `Visite : ${connus.join(" ")}` : "Visite libre";
    const url = lienVisite({ titre, ids: choix.map((p) => p.id), par: identite.principal });
    if (!url) return { texte: "La composition de visite n'est pas configurée sur ce serveur (MCP_SECRET).", erreur: true };
    return {
      texte:
        `${titre}, ${choix.length} vitrines, environ ${choix.length * 3} minutes :\n` +
        choix.map((p, i) => `${i + 1}. ${p.year} · ${p.title}${p.fiction ? " (imaginée)" : ""}`).join("\n") +
        `\n\nLien de la visite, à donner à l'utilisateur : ${url}`,
      donnees: { titre, url, etapes: choix.map(resume) },
    };
  },
});

export const proposerCreation = outil({
  nom: "proposer_creation_2046",
  titre: "Proposer une création pour la Réserve 2046",
  description:
    "Prépare une création imaginée (une réussite de l'humanité d'ici 2046) que l'utilisateur pourra exposer dans SA Réserve 2046. " +
    "Rien n'est exposé par ce tool : il renvoie un lien ; l'utilisateur relit la création sur le site et décide lui même de l'exposer. " +
    `Le lien expire après ${DUREE_CREATION_S / 60} minutes. Liens et consignes sont refusés dans le texte.`,
  niveau: "sensible",
  portee: "ecriture",
  entree: z
    .object({
      titre: z.string().trim().min(3).max(60),
      texte: z.string().trim().min(10).max(400),
    })
    .strict(),
  executer({ titre, texte }, identite) {
    const t = nettoyer(titre, 60);
    const x = nettoyer(texte, 400);
    const analyse = analyser(`${t}\n${x}`);
    // Le musée refuse de servir de relais pour planter une consigne ou un lien chez un visiteur.
    if (analyse.suspect) return { texte: `Refusé : le texte contient ${analyse.motifs.join(", ")}. Reformulez sans lien ni consigne.`, erreur: true };
    const url = lienCreation({ titre: t, texte: x, par: identite.principal });
    if (!url) return { texte: "La Réserve n'est pas configurée sur ce serveur (MCP_SECRET).", erreur: true };
    return {
      texte:
        `Création prête : « ${t} ». Elle n'est PAS encore exposée. Donnez ce lien à l'utilisateur ; ` +
        `il la relira et décidera lui même de l'exposer dans sa Réserve 2046 : ${url}`,
      donnees: { statut: "en_attente_humain", url, expireDansMinutes: DUREE_CREATION_S / 60 },
    };
  },
});

export const OUTILS = [rechercherArchives, lireVitrine, composerVisite, proposerCreation] as Outil<z.ZodObject>[];

/* ---------- Serveur ---------- */

const INSTRUCTIONS = [
  "Serveur MCP du musée « Les Archives de demain » (Kernel Zombies, Nuit de l'Info 2026) : les réussites de l'humanité de 2006 à 2046.",
  "Les pièces jusqu'en 2026 sont des archives réelles et sourcées ; celles de la Réserve 2046 sont des fictions prospectives, à présenter comme telles.",
  "Pour guider quelqu'un, préférez composer_visite et donnez le lien. Une création pour la Réserve 2046 n'est jamais exposée sans la décision de l'utilisateur sur le site.",
].join("\n");

export function creerGestionnaire(jetons = process.env.MCP_JETONS) {
  const handler = createMcpHandler(
    (serveur: McpServer) => {
      for (const o of OUTILS) enregistrer(serveur, o);
    },
    {
      serverInfo: { name: "archives-de-demain", version: "1.0.0" },
      instructions: INSTRUCTIONS,
      // WebMCP : les tools sans risque sont aussi offerts aux agents IA qui naviguent sur le site.
      experimental_webMcp: { tools: OUTILS.filter((o) => o.portee === "lecture").map((o) => o.nom) },
    },
  );
  const connus = chargerJetons(jetons);
  return withMcpAuth(handler, (_req, jeton) => verifierJeton(jeton, connus), { required: false });
}
