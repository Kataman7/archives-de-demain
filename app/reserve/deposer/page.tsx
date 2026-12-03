import type { Metadata } from "next";
import Link from "next/link";
import Decision from "@/components/DecisionCreation";
import { lireCreation } from "@/lib/mcp/liens";

export const metadata: Metadata = {
  title: "Une création attend votre décision",
  robots: { index: false },
};

type Props = { searchParams: Promise<{ c?: string | string[] }> };

/**
 * Page de décision humaine pour le tool MCP « proposer_creation_2046 ».
 * La signature est vérifiée côté serveur ; l'exposition n'a lieu que si
 * le visiteur clique, dans SON navigateur. L'IA ne peut pas le faire à sa place.
 */
export default async function Deposer({ searchParams }: Props) {
  const { c } = await searchParams;
  const creation = lireCreation(typeof c === "string" ? c : undefined);

  return (
    <main id="contenu" className="room" style={{ ["--room" as string]: "var(--lime)" }}>
      <section className="room-hero">
        <div className="room-hero-text">
          <p className="kicker room-kicker">Réserve 2046 · proposition d’une IA</p>
          {creation ? (
            <>
              <h1 className="room-title">{creation.titre}</h1>
              <p className="room-intro">{creation.texte}</p>
              <p className="mono">Proposée par un assistant IA. Elle ne sera exposée que si vous le décidez.</p>
              <Decision titre={creation.titre} texte={creation.texte} />
            </>
          ) : (
            <>
              <h1 className="room-title">Proposition expirée</h1>
              <p className="room-intro">Ce lien est invalide ou a dépassé ses 30 minutes. Rien n’a été ajouté à votre Réserve.</p>
              <p>
                <Link className="button" href="/#aile-2">
                  Visiter la Réserve 2046
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
