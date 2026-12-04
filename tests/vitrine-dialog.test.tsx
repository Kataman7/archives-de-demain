// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import VitrineDialog from "@/components/VitrineDialog";
import { guide, pieceById } from "@/lib/museum";
import { agir, creerScene } from "./monter";

const scene = creerScene();
afterEach(() => scene.demonter());

const monter = (ancre: string) => {
  history.replaceState(null, "", `/${ancre}`);
  return scene.monter(<VitrineDialog />);
};

const titre = () => document.querySelector("dialog h2")?.textContent ?? null;
const lien = (texte: string) =>
  [...document.querySelectorAll<HTMLAnchorElement>("dialog .actions a")].find((a) => a.textContent?.includes(texte));
const touche = (key: string) => agir(() => window.dispatchEvent(new KeyboardEvent("keydown", { key })));

describe("vitrine ouverte par l'URL", () => {
  it("ouvre la première étape de la visite guidée, sans bouton Précédente", async () => {
    await monter("#etape-1");
    expect(titre()).toBe(pieceById(guide[0])?.title);
    expect(lien("Précédente")).toBeUndefined();
    expect(lien("Étape suivante")?.getAttribute("href")).toBe("#etape-2");
  });

  it("propose de transmettre un souvenir à la dernière étape", async () => {
    await monter(`#etape-${guide.length}`);
    expect(lien("Transmettre")?.getAttribute("href")).toBe("#transmission");
    expect(lien("Précédente")?.getAttribute("href")).toBe(`#etape-${guide.length - 1}`);
  });

  it("navigue au clavier : flèche droite puis flèche gauche", async () => {
    await monter("#etape-1");
    await touche("ArrowRight");
    expect(location.hash).toBe("#etape-2");
    expect(titre()).toBe(pieceById(guide[1])?.title);
    await touche("ArrowLeft");
    expect(location.hash).toBe("#etape-1");
  });

  it("ne recule pas avant la première vitrine", async () => {
    await monter("#etape-1");
    await touche("ArrowLeft");
    expect(location.hash).toBe("#etape-1");
  });

  it("ouvre une pièce du catalogue en parcours libre", async () => {
    await monter("#piece-webb");
    expect(titre()).toBe(pieceById("webb")?.title);
    expect(lien("Vitrine suivante")?.getAttribute("href")).toMatch(/^#piece-/);
  });

  it("reste fermée pour une ancre inconnue", async () => {
    await monter("#piece-inconnue");
    expect(document.querySelector("dialog[open]")).toBeNull();
  });
});
