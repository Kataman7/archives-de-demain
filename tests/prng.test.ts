import { describe, expect, it } from "vitest";
import { empreinte32, mulberry32 } from "@/lib/prng";

/**
 * Valeurs de référence calculées avec l'implémentation d'origine de GenArt (avant extraction) :
 * elles garantissent que les visuels générés restent identiques au pixel près.
 */
const REFERENCE = {
  webb: { hash: 3871634057, premiers: [0.03251756401732564, 0.034988119499757886, 0.5344274318777025] },
  paris: { hash: 1341829536, premiers: [0.9077014077920467, 0.38513522618450224, 0.9959693783894181] },
  refuges: { hash: 2030550190, premiers: [0.7265616229269654, 0.6424417656380683, 0.4234172475989908] },
  x: { hash: 4245442695, premiers: [0.4801359330303967, 0.10925848642364144, 0.8231615843251348] },
};

describe("empreinte32 (FNV-1a)", () => {
  it.each(Object.entries(REFERENCE))("donne la même empreinte qu'avant pour « %s »", (graine, ref) => {
    expect(empreinte32(graine)).toBe(ref.hash);
  });

  it("renvoie un entier non signé sur 32 bits", () => {
    const h = empreinte32("une graine assez longue pour faire déborder le calcul");
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });
});

describe("mulberry32", () => {
  it.each(Object.entries(REFERENCE))("produit la même suite qu'avant pour « %s »", (_graine, ref) => {
    const r = mulberry32(ref.hash);
    expect([r(), r(), r()]).toEqual(ref.premiers);
  });

  it("reste identique à l'original sur 10 000 tirages", () => {
    const r = mulberry32(REFERENCE.webb.hash);
    let somme = 0;
    for (let i = 0; i < 10_000; i++) somme += r();
    expect(somme).toBe(5032.461508394685);
  });

  it("reste dans [0, 1[", () => {
    const r = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
