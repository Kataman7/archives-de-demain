import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accueil from "@/app/page";
import Deposer from "@/app/reserve/deposer/page";
import Salle, { generateMetadata, generateStaticParams } from "@/app/salle/[slug]/page";
import Visite from "@/app/visite/page";
import MuseumState from "@/components/MuseumState";
import VitrineDialog from "@/components/VitrineDialog";
import SiteHeader from "@/components/SiteHeader";
import TimelineRail from "@/components/TimelineRail";
import { signer } from "@/lib/mcp/garde";
import { rooms } from "@/lib/museum";

/** Rendu serveur dans le même contexte que le layout du site. */
const rendre = (contenu: ReactNode) =>
  renderToStaticMarkup(
    <MuseumState>
      <SiteHeader />
      <TimelineRail />
      {contenu}
      <VitrineDialog />
    </MuseumState>,
  );

describe("hall du musée", () => {
  it("présente les cinq portes et la visite guidée", () => {
    const html = rendre(<Accueil />);
    for (const salle of rooms) expect(html).toContain(salle.name.replace("&", "&amp;"));
    expect(html).toContain('href="#etape-1"');
  });
});

describe("salles", () => {
  it("génère une page par salle", () => {
    expect(generateStaticParams().map((p) => p.slug)).toEqual(rooms.map((r) => r.id));
  });

  it.each(rooms.map((r) => r.id))("affiche la salle %s avec ses vitrines", async (slug) => {
    const page = await Salle({ params: Promise.resolve({ slug }) });
    const html = rendre(page);
    expect(html).toContain('class="exhibit"');
    const meta = await generateMetadata({ params: Promise.resolve({ slug }) });
    expect(String(meta.title)).toContain("Porte");
  });

  it("n'a pas de métadonnées pour une salle inconnue", async () => {
    expect(await generateMetadata({ params: Promise.resolve({ slug: "cuisine" }) })).toEqual({});
  });
});

describe("visite composée par une IA", () => {
  it("joue un parcours signé, étape par étape", async () => {
    const v = signer({ titre: "Visite : espace", ids: ["stardust", "webb"], par: "test" }, 60);
    const html = rendre(await Visite({ searchParams: Promise.resolve({ v }) }));
    expect(html).toContain("Visite : espace");
    expect(html).toContain('href="#piece-webb"');
    expect(html).toContain("Étape 02");
  });

  it("refuse un lien absent ou forgé", async () => {
    const html = rendre(await Visite({ searchParams: Promise.resolve({ v: "faux.lien" }) }));
    expect(html).toContain("Ce parcours a expiré");
  });
});

describe("décision humaine pour la Réserve 2046", () => {
  it("affiche la proposition et les deux choix", async () => {
    const c = signer({ titre: "Les rivières rendues", texte: "Chaque ville rouvre une rivière.", par: "test" }, 60);
    const html = rendre(await Deposer({ searchParams: Promise.resolve({ c }) }));
    expect(html).toContain("Les rivières rendues");
    expect(html).toContain("Exposer dans ma Réserve");
    expect(html).toContain("Écarter");
  });

  it("n'expose rien quand la proposition a expiré", async () => {
    const c = signer({ titre: "x", texte: "y", par: "test" }, -1);
    const html = rendre(await Deposer({ searchParams: Promise.resolve({ c }) }));
    expect(html).toContain("Proposition expirée");
    expect(html).not.toContain("Exposer dans ma Réserve");
  });
});
