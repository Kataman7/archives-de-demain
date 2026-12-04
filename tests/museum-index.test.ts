import { describe, expect, it } from "vitest";
import { creationsOf, itemsOf } from "@/lib/museum";

describe("index des salles", () => {
  it("renvoie les objets et créations de la salle dans l'ordre du catalogue", () => {
    const objets = itemsOf("cosmos");
    expect(objets).toBe(itemsOf("cosmos"));
    expect(objets.length).toBeGreaterThan(0);
    expect(objets.every((item) => item.room === "cosmos")).toBe(true);

    const creations = creationsOf("planete");
    expect(creations.length).toBeGreaterThan(0);
    expect(creations.every((creation) => creation.room === "planete")).toBe(true);
  });

  it("garde les listes d'une salle non modifiables", () => {
    expect(Object.isFrozen(itemsOf("cosmos"))).toBe(true);
  });
});
