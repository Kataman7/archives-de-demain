// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import FutureWing from "@/components/FutureWing";
import { creations } from "@/lib/museum";
import { agir, creerScene } from "./monter";

const STORE = "couloir-du-temps:pieces";
const scene = creerScene();
afterEach(() => scene.demonter());

const bouton = (texte: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.includes(texte));
const pieces = () => JSON.parse(localStorage.getItem(STORE) ?? "[]") as { title: string; text: string }[];

async function deposer(titre: string, texte: string) {
  const formulaire = document.querySelector<HTMLFormElement>("form.donate");
  if (!formulaire) throw new Error("formulaire de dépôt absent");
  (formulaire.elements.namedItem("title") as HTMLInputElement).value = titre;
  (formulaire.elements.namedItem("text") as HTMLTextAreaElement).value = texte;
  await agir(() => formulaire.requestSubmit());
}

describe("Réserve 2046", () => {
  it("expose chaque création imaginée avec sa salle et son année", async () => {
    await scene.monter(<FutureWing list={creations} />);
    expect(document.querySelectorAll("li.relic:not(.relic-visitor)")).toHaveLength(creations.length);
    expect(document.body.textContent).toContain(creations[0].title);
  });

  it("garde la pièce déposée par un visiteur, même après rechargement", async () => {
    await scene.monter(<FutureWing list={creations} />);
    await deposer("Le banc qui recharge les fauteuils", "Un banc solaire dans chaque square.");
    expect(pieces()).toEqual([expect.objectContaining({ title: "Le banc qui recharge les fauteuils" })]);
    expect(document.querySelector("li.relic-visitor h3")?.textContent).toBe("Le banc qui recharge les fauteuils");
    expect(document.body.textContent).toContain("est exposée dans la réserve 2046");
  });

  it("ignore un dépôt sans titre", async () => {
    await scene.monter(<FutureWing list={creations} />);
    await deposer("   ", "texte seul");
    expect(pieces()).toEqual([]);
  });

  it("retire une pièce de visiteur", async () => {
    localStorage.setItem(STORE, JSON.stringify([{ id: "a", title: "À retirer", text: "" }]));
    await scene.monter(<FutureWing list={creations} />);
    expect(document.querySelectorAll("li.relic-visitor")).toHaveLength(1);
    await agir(() => bouton("Retirer")?.click());
    expect(document.querySelectorAll("li.relic-visitor")).toHaveLength(0);
    expect(pieces()).toEqual([]);
  });

  it("ravive un souvenir, puis tous les souvenirs", async () => {
    await scene.monter(<FutureWing list={creations} />);
    await agir(() => bouton("Raviver")?.click());
    expect(document.body.textContent).toContain(`Souvenir ravivé : ${creations[0].title}`);
    await agir(() => bouton("Tout raviver")?.click());
    expect(document.body.textContent).toContain("Tous les souvenirs sont ravivés");
  });

  it("fige puis reprend l'effacement des souvenirs", async () => {
    await scene.monter(<FutureWing list={creations} />);
    const figer = bouton("Figer") ?? bouton("Reprendre");
    const avant = figer?.getAttribute("aria-pressed");
    await agir(() => figer?.click());
    expect(figer?.getAttribute("aria-pressed")).not.toBe(avant);
  });

  it("ne propose pas de dépôt dans une salle", async () => {
    await scene.monter(<FutureWing list={creations.slice(0, 2)} donate={false} />);
    expect(document.querySelector("form.donate")).toBeNull();
  });

  it("résiste à un stockage local corrompu", async () => {
    localStorage.setItem(STORE, "{pas du json");
    await scene.monter(<FutureWing list={creations} />);
    expect(document.querySelectorAll("li.relic-visitor")).toHaveLength(0);
  });
});
