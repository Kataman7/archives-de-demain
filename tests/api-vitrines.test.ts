import { describe, expect, it } from "vitest";
import { GET as vitrine } from "@/app/api/vitrines/[id]/route";
import { GET as catalogue } from "@/app/api/vitrines/route";
import { pieces, rooms } from "@/lib/museum";

const appeler = (requete: string) => catalogue(new Request(`http://localhost/api/vitrines${requete}`));

describe("GET /api/vitrines", () => {
  it("renvoie tout le catalogue et la période du musée", async () => {
    const res = appeler("");
    expect(res.status).toBe(200);
    const corps = await res.json();
    expect(corps.periode).toEqual({ debut: 2006, fin: 2046 });
    expect(corps.total).toBe(pieces.length);
  });

  it.each(rooms.map((r) => r.id))("filtre les archives réelles de la salle %s", async (salle) => {
    const corps = await appeler(`?salle=${salle}`).json();
    expect(corps.total).toBeGreaterThan(0);
    expect(corps.vitrines.every((p: { room: string; fiction: boolean }) => p.room === salle && !p.fiction)).toBe(true);
  });

  it("réunit les créations imaginées dans la salle avenir", async () => {
    const corps = await appeler("?salle=avenir").json();
    expect(corps.total).toBe(pieces.filter((p) => p.fiction).length);
    expect(corps.vitrines.every((p: { fiction: boolean }) => p.fiction)).toBe(true);
  });

  it("refuse une salle inconnue avec un 400 qui liste les salles valides", async () => {
    const res = appeler("?salle=cuisine");
    expect(res.status).toBe(400);
    expect((await res.json()).salles).toContain("avenir");
  });
});

describe("GET /api/vitrines/[id]", () => {
  it("renvoie le cartel d'une vitrine connue", async () => {
    const res = await vitrine(new Request("http://localhost/api/vitrines/webb"), { params: Promise.resolve({ id: "webb" }) });
    expect(res.status).toBe(200);
    expect((await res.json()).title).toContain("James Webb");
  });

  it("répond 404 pour une vitrine inconnue", async () => {
    const res = await vitrine(new Request("http://localhost/api/vitrines/zzz"), { params: Promise.resolve({ id: "zzz" }) });
    expect(res.status).toBe(404);
  });
});
