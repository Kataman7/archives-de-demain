import { beforeAll, describe, expect, it } from "vitest";
import { clamp, drawKnot, mix, paintScene, type SceneName } from "@/lib/scenes";

/** Contexte 2D simulé : accepte tout appel et compte les ordres de dessin. */
function faux2d() {
  const appels: string[] = [];
  const degrade = { addColorStop: () => undefined };
  const contexte: Record<string | symbol, unknown> = {};
  const proxy: unknown = new Proxy(contexte, {
    get(cible, nom) {
      if (nom in cible) return cible[nom];
      return (...args: unknown[]) => {
        appels.push(String(nom));
        if (typeof nom === "string" && nom.startsWith("create")) return degrade;
        if (nom === "measureText") return { width: String(args[0] ?? "").length * 6 };
        return undefined;
      };
    },
    set(cible, nom, valeur) {
      cible[nom] = valeur;
      return true;
    },
  });
  return { contexte: proxy, appels };
}

function fauxCanvas(largeur = 420, hauteur = 238) {
  const { contexte, appels } = faux2d();
  const canvas = {
    width: 0,
    height: 0,
    getBoundingClientRect: () => ({ width: largeur, height: hauteur }),
    getContext: () => contexte,
  };
  return { canvas: canvas as unknown as HTMLCanvasElement, appels };
}

beforeAll(() => {
  // Les scènes lisent la densité de pixels de l'écran.
  (globalThis as { window?: unknown }).window ??= { devicePixelRatio: 2 };
  // Path2D n'existe que dans les navigateurs : une doublure suffit, le contexte simulé l'accepte.
  (globalThis as { Path2D?: unknown }).Path2D ??= class {
    moveTo() {}
    lineTo() {}
    bezierCurveTo() {}
    quadraticCurveTo() {}
    arc() {}
    closePath() {}
  };
});

const SCENES: SceneName[] = ["stardust", "paris", "webb", "repair", "garden", "refuge", "solar", "blackHole"];

describe("outils de calcul", () => {
  it("clamp borne entre 0 et 1", () => {
    expect([clamp(-3), clamp(0.4), clamp(9)]).toEqual([0, 0.4, 1]);
  });

  it("mix interpole linéairement", () => {
    expect([mix(0, 10, 0), mix(0, 10, 0.5), mix(0, 10, 1)]).toEqual([0, 5, 10]);
  });
});

describe("scènes animées des vitrines", () => {
  it.each(SCENES)("dessine la scène %s à chaque étape de l'animation", (scene) => {
    for (const progres of [0, 0.25, 0.5, 0.75, 1]) {
      const { canvas, appels } = fauxCanvas();
      expect(() => paintScene(canvas, scene, progres)).not.toThrow();
      expect(appels.length).toBeGreaterThan(5);
    }
  });

  it.each(SCENES)("dessine la vignette de la scène %s", (scene) => {
    const { canvas, appels } = fauxCanvas(320, 160);
    paintScene(canvas, scene, 1, true);
    expect(appels).toContain("restore");
  });

  it("adapte la taille du canvas à la densité de l'écran", () => {
    const { canvas } = fauxCanvas(420, 238);
    paintScene(canvas, "webb", 1);
    expect(canvas.width).toBeGreaterThan(420);
  });

  it("ne dessine rien dans un canvas invisible", () => {
    const { canvas, appels } = fauxCanvas(0, 0);
    paintScene(canvas, "webb", 1);
    expect(appels).toHaveLength(0);
  });
});

describe("nœud de mémoire du hall", () => {
  it.each([0, 0.5, 1])("se dessine avec une intensité %s", (intensite) => {
    const { canvas, appels } = fauxCanvas(800, 600);
    expect(() => drawKnot(canvas, 1.2, 0.1, -0.1, intensite)).not.toThrow();
    expect(appels.length).toBeGreaterThan(10);
  });
});
