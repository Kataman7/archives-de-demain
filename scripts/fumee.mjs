// Test de fumée d'un déploiement : npm run fumee -- <url-endpoint-mcp> [jeton]
// À lancer après chaque déploiement : il vérifie ce que le jury va tester.
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const [url = "http://localhost:3000/api/mcp", jeton] = process.argv.slice(2);
let echecs = 0;
const verifier = (ok, message) => {
  console.log(`${ok ? "OK   " : "ECHEC"} ${message}`);
  if (!ok) echecs++;
};

async function client(j) {
  const c = new Client({ name: "fumee", version: "1.0.0" });
  const headers = j ? { Authorization: `Bearer ${j}` } : {};
  await c.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers } }));
  return c;
}

const anonyme = await client();
const { tools } = await anonyme.listTools();
verifier(tools.length === 4, `${tools.length} tools : ${tools.map((t) => t.name).join(", ")}`);
const recherche = await anonyme.callTool({ name: "rechercher_archives", arguments: { texte: "Webb" } });
verifier(!recherche.isError, "recherche anonyme acceptée");
const visite = await anonyme.callTool({ name: "composer_visite", arguments: { theme: "climat" } });
verifier(!visite.isError && String(visite.structuredContent?.url).includes("/visite?v="), "visite composée et signée");
const sansJeton = await anonyme.callTool({ name: "proposer_creation_2046", arguments: { titre: "Test", texte: "Un test de fumée." } });
verifier(sansJeton.isError === true, "proposition refusée sans jeton");
await anonyme.close();

if (jeton) {
  const jury = await client(jeton);
  const r = await jury.callTool({ name: "proposer_creation_2046", arguments: { titre: "Test", texte: "Un test de fumée." } });
  verifier(r.structuredContent?.statut === "en_attente_humain", "proposition en attente de décision humaine");
  await jury.close();
}
process.exit(echecs ? 1 : 0);
