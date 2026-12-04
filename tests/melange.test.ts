import { describe, expect, it } from "vitest";
import { entierAleatoire, melanger } from "@/lib/melange";

describe("entierAleatoire", () => {
  it("reste dans l'intervalle demandé", () => {
    for (let i = 0; i < 500; i++) {
      const n = entierAleatoire(7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }
  });

  it("atteint toutes les valeurs possibles", () => {
    const vues = new Set(Array.from({ length: 400 }, () => entierAleatoire(4)));
    expect([...vues].sort()).toEqual([0, 1, 2, 3]);
  });

  it.each([0, -1, 1.5, 2 ** 33])("refuse la borne %s", (borne) => {
    expect(() => entierAleatoire(borne)).toThrow(RangeError);
  });
});

describe("melanger", () => {
  it("garde exactement les mêmes éléments sans modifier l'original", () => {
    const original = [1, 2, 3, 4, 5, 6];
    const copie = melanger(original);
    expect(copie).not.toBe(original);
    expect([...copie].sort()).toEqual(original);
    expect(original).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("applique Fisher-Yates avec la source fournie", () => {
    // Une source qui renvoie toujours 0 fait remonter chaque élément en tête : ordre déterministe.
    expect(melanger(["a", "b", "c", "d"], () => 0)).toEqual(["b", "c", "d", "a"]);
  });

  it("gère les listes vides ou à un élément", () => {
    expect(melanger([])).toEqual([]);
    expect(melanger(["seul"])).toEqual(["seul"]);
  });
});
