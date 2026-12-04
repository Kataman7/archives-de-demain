import { describe, expect, it } from "vitest";
import { guide, indexDePiece, pieceById, pieces } from "@/lib/museum";
import {
  ancrePour,
  ancrePrecedente,
  ancreSuivante,
  FIN_DE_VISITE,
  lireAncre,
  longueurParcours,
} from "@/lib/parcours";

describe("lireAncre", () => {
  it("ouvre une pièce du catalogue en parcours libre", () => {
    const route = lireAncre("#piece-webb");
    expect(route).toMatchObject({ voyage: false, piece: { id: "webb" } });
    expect(route && "index" in route ? pieces[route.index].id : null).toBe("webb");
  });

  it.each(guide.map((id, i) => [i + 1, id] as const))("suit l'étape %s de la visite guidée (%s)", (n, id) => {
    expect(lireAncre(`#etape-${n}`)).toMatchObject({ voyage: true, index: n - 1, piece: { id } });
  });

  it("reconnaît la fin de visite", () => {
    expect(lireAncre(FIN_DE_VISITE)).toEqual({ exit: true });
  });

  it.each(["", "#", "#piece-", "#piece-inconnue", "#etape-0", `#etape-${guide.length + 1}`, "#etape-1x", "#autre"])(
    "ignore l'ancre « %s »",
    (ancre) => {
      expect(lireAncre(ancre)).toBeNull();
    },
  );
});

describe("navigation", () => {
  it("compte les étapes de chaque parcours", () => {
    expect(longueurParcours(true)).toBe(guide.length);
    expect(longueurParcours(false)).toBe(pieces.length);
  });

  it("construit les ancres et fait l'aller retour avec lireAncre", () => {
    for (const voyage of [true, false]) {
      for (let i = 0; i < longueurParcours(voyage); i++) {
        expect(lireAncre(ancrePour(i, voyage))).toMatchObject({ index: i, voyage });
      }
    }
  });

  it("passe à la vitrine suivante puis termine la visite", () => {
    expect(ancreSuivante(0, true)).toBe("#etape-2");
    expect(ancreSuivante(guide.length - 1, true)).toBe(FIN_DE_VISITE);
    expect(ancreSuivante(0, false)).toBe(`#piece-${pieces[1].id}`);
    expect(ancreSuivante(pieces.length - 1, false)).toBe(FIN_DE_VISITE);
  });

  it("revient en arrière, sauf depuis la première vitrine", () => {
    expect(ancrePrecedente(0, true)).toBeNull();
    expect(ancrePrecedente(2, true)).toBe("#etape-2");
    expect(ancrePrecedente(1, false)).toBe(`#piece-${pieces[0].id}`);
  });
});

describe("catalogue indexé", () => {
  it("retrouve une pièce par son id et sa position sans parcourir la liste", () => {
    const piece = pieceById("webb");
    expect(piece).toMatchObject({ id: "webb" });
    expect(piece && indexDePiece(piece)).toBe(pieces.findIndex((p) => p.id === "webb"));
    expect(pieceById("inconnue")).toBeUndefined();
    expect(indexDePiece({ id: "inconnue" } as (typeof pieces)[number])).toBe(-1);
  });

  it("garde le catalogue non modifiable", () => {
    expect(Object.isFrozen(pieces)).toBe(true);
  });
});
