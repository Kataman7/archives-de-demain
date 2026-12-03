"use client";

import { useState } from "react";

/** Même clé que la Réserve 2046 (FutureWing) : la création rejoint les pièces du visiteur. */
const STORE = "couloir-du-temps:pieces";

export default function DecisionCreation({ titre, texte }: { titre: string; texte: string }) {
  const [etat, setEtat] = useState<"attente" | "exposee" | "refusee" | "impossible">("attente");

  function exposer() {
    try {
      const actuelles = JSON.parse(localStorage.getItem(STORE) ?? "[]");
      const liste = Array.isArray(actuelles) ? actuelles : [];
      localStorage.setItem(STORE, JSON.stringify([{ id: crypto.randomUUID(), title: titre, text: texte, via: "ia" }, ...liste]));
      setEtat("exposee");
      window.location.assign("/#aile-2");
    } catch {
      setEtat("impossible");
    }
  }

  if (etat === "refusee") return <p role="status">Proposition écartée. Rien n’a été ajouté à votre Réserve.</p>;
  if (etat === "impossible") return <p role="alert">Votre navigateur bloque le stockage local : la création ne peut pas être exposée.</p>;
  if (etat === "exposee") return <p role="status">Exposée. Direction la Réserve 2046…</p>;

  return (
    <p style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
      <button type="button" className="button primary" onClick={exposer}>
        Exposer dans ma Réserve
      </button>
      <button type="button" className="button" onClick={() => setEtat("refusee")}>
        Écarter
      </button>
    </p>
  );
}
