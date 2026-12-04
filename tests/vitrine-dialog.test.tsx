// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MuseumState from "@/components/MuseumState";
import VitrineDialog from "@/components/VitrineDialog";
import { guide, pieceById } from "@/lib/museum";

/** Ce que jsdom n'implémente pas : simulé au plus simple, avant même l'import des composants. */
vi.hoisted(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const dialogue = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  dialogue.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  dialogue.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
  window.matchMedia ??= ((requete: string) => ({
    matches: requete.includes("reduce"),
    media: requete,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  window.scrollTo = () => undefined;
});

let conteneur: HTMLDivElement;
let racine: Root;

beforeEach(() => {
  conteneur = document.createElement("div");
  document.body.append(conteneur);
  racine = createRoot(conteneur);
});

afterEach(() => {
  act(() => racine.unmount());
  conteneur.remove();
  history.replaceState(null, "", "/");
});

const monter = async (ancre: string) => {
  history.replaceState(null, "", `/${ancre}`);
  await act(async () => {
    racine.render(
      <MuseumState>
        <VitrineDialog />
      </MuseumState>,
    );
  });
};

const titre = () => document.querySelector("dialog h2")?.textContent ?? null;
const lien = (texte: string) =>
  [...document.querySelectorAll<HTMLAnchorElement>("dialog .actions a")].find((a) => a.textContent?.includes(texte));
const touche = async (key: string) => {
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key }));
  });
};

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
