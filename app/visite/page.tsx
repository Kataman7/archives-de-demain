import type { Metadata } from "next";
import Link from "next/link";
import PieceArt from "@/components/PieceArt";
import Outro from "@/components/Outro";
import { roomById } from "@/lib/museum";
import { lireVisite } from "@/lib/mcp/liens";

export const metadata: Metadata = {
  title: "Visite composée",
  description: "Un parcours du musée composé sur mesure par une IA.",
  robots: { index: false },
};

type Props = { searchParams: Promise<{ v?: string | string[] }> };

/** Joue un parcours composé par le tool MCP « composer_visite ». Le lien est signé : rien d'autre ne s'affiche ici. */
export default async function Visite({ searchParams }: Props) {
  const { v } = await searchParams;
  const visite = lireVisite(typeof v === "string" ? v : undefined);

  if (!visite) {
    return (
      <main id="contenu" className="room" style={{ ["--room" as string]: "var(--lavender)" }}>
        <section className="room-hero">
          <div className="room-hero-text">
            <p className="kicker room-kicker">Visite composée</p>
            <h1 className="room-title">Ce parcours a expiré</h1>
            <p className="room-intro">
              Le lien est invalide ou trop ancien. Demandez à votre IA d’en composer un nouveau, ou suivez la visite guidée du musée.
            </p>
            <p>
              <Link className="button primary" href="/#etape-1">
                Suivre la visite guidée
              </Link>
            </p>
          </div>
        </section>
      </main>
    );
  }

  const { titre, etapes } = visite;
  return (
    <div className="room" style={{ ["--room" as string]: "var(--lavender)" }}>
      <main id="contenu">
        <section className="room-hero">
          <div className="room-hero-text">
            <p className="kicker room-kicker">Parcours composé par une IA · {etapes.length} vitrines</p>
            <h1 className="room-title">{titre}</h1>
            <p className="room-intro">
              Une traversée chronologique de {etapes[0].year} à {etapes.at(-1)!.year}. Ouvrez les vitrines dans l’ordre des étapes, puis revenez ici pour la suivante.
            </p>
            <dl className="hero-stats mono">
              <div>
                <dt>Vitrines</dt>
                <dd>{etapes.length}</dd>
              </div>
              <div>
                <dt>Durée</dt>
                <dd>{etapes.length * 3} min</dd>
              </div>
              <div>
                <dt>Imaginées</dt>
                <dd>{etapes.filter((p) => p.fiction).length}</dd>
              </div>
            </dl>
          </div>
        </section>

        <ol className="exhibits">
          {etapes.map((p, i) => (
            <li key={p.id} className="exhibit" data-year={p.year}>
              <a className="exhibit-media corners" href={`#piece-${p.id}`} data-cursor={p.vitrine ? "Animer" : "Ouvrir"}>
                <PieceArt piece={p} />
                <span className="exhibit-open mono">{p.vitrine ? "▶ Animer la vitrine" : "Ouvrir la vitrine"}</span>
              </a>
              <div className="exhibit-text">
                <p className="exhibit-year" aria-hidden="true">
                  {p.year}
                </p>
                <p className="mono exhibit-meta">
                  <span>Étape {String(i + 1).padStart(2, "0")}</span>
                  <span>{roomById(p.room).name}</span>
                  {p.fiction && <span>Fiction 2046</span>}
                </p>
                <h2>{p.title}</h2>
                <p>{p.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <Outro />
      </main>
    </div>
  );
}
