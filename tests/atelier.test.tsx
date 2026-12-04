// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import Atelier from "@/components/Atelier";
import { pieces } from "@/lib/museum";
import { agir, creerScene } from "./monter";

const scene = creerScene();
afterEach(() => {
  scene.demonter();
  vi.restoreAllMocks();
});

const bouton = (texte: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.includes(texte));
const anneeDe = (question: string) => {
  const titre = question.replace(/ — en quelle année \?$/, "");
  const piece = pieces.find((p) => p.title === titre);
  if (!piece) throw new Error(`archive inconnue : ${titre}`);
  return piece.year;
};

describe("défi « À quelle date ? »", () => {
  it("enchaîne cinq archives et compte les bonnes réponses", async () => {
    await scene.monter(<Atelier />);
    await agir(() => bouton("Commencer le défi")?.click());
    for (let manche = 1; manche <= 5; manche++) {
      expect(document.querySelector(".manche")?.textContent).toContain(`Archive ${manche} sur 5`);
      const annee = anneeDe(document.querySelector("#defi .question")?.textContent ?? "");
      const choix = [...document.querySelectorAll<HTMLButtonElement>(".reponses button")];
      expect(choix).toHaveLength(3);
      // Bonne réponse aux manches impaires, mauvaise aux manches paires.
      const cible = manche % 2 ? choix.find((b) => b.textContent === String(annee)) : choix.find((b) => b.textContent !== String(annee));
      await agir(() => cible?.click());
      expect(document.querySelector(".verdict")?.textContent).toMatch(manche % 2 ? /Bonne réponse/ : /L’archive date de/);
      expect(choix.every((b) => b.disabled)).toBe(true);
      await agir(() => bouton(manche === 5 ? "Voir mon score" : "Archive suivante")?.click());
    }
    expect(document.querySelector("#defi .question")?.textContent).toBe("Votre score : 3 / 5");
    expect(bouton("Rejouer au défi")).toBeDefined();
  });
});

describe("carnet de visite", () => {
  it("est vide au départ et n'exporte rien", async () => {
    await scene.monter(<Atelier />);
    expect(bouton("Télécharger mon carnet")?.disabled).toBe(true);
  });

  it("liste les souvenirs gardés, les retire et les exporte en texte", async () => {
    localStorage.setItem("kernel-zombies.carnet.v2", JSON.stringify(["webb", "paris"]));
    const creer = vi.fn(() => "blob:carnet");
    URL.createObjectURL = creer;
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await scene.monter(<Atelier />);
    expect(document.querySelectorAll(".souvenirs li")).toHaveLength(2);

    const exporter = bouton("Télécharger mon carnet");
    await agir(() => exporter?.click());
    expect(creer).toHaveBeenCalledOnce();

    const retirer = document.querySelector<HTMLButtonElement>('.souvenirs button[aria-label^="Retirer"]');
    await agir(() => retirer?.click());
    expect(document.querySelectorAll(".souvenirs li")).toHaveLength(1);
  });
});
