import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import MuseumState from "@/components/MuseumState";

/** Monte un composant dans le contexte du musée, comme le layout du site, pour les tests jsdom. */
export function creerScene() {
  let conteneur: HTMLDivElement | null = null;
  let racine: Root | null = null;

  return {
    async monter(contenu: ReactNode) {
      conteneur = document.createElement("div");
      document.body.append(conteneur);
      racine = createRoot(conteneur);
      await act(async () => {
        racine?.render(<MuseumState>{contenu}</MuseumState>);
      });
      return conteneur;
    },
    demonter() {
      act(() => racine?.unmount());
      conteneur?.remove();
      localStorage.clear();
      history.replaceState(null, "", "/");
    },
  };
}

/** Exécute une action utilisateur et laisse React appliquer ses mises à jour. */
export const agir = (action: () => void) =>
  act(async () => {
    action();
  });
