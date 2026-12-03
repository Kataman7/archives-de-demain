// Crée un jeton MCP : npm run jeton -- <nom> [lecture|lecture+ecriture]
// Le jeton en clair n'est affiché qu'une fois ; le serveur ne stocke que son empreinte.
import { createHash, randomBytes } from "node:crypto";

const [nom = "jury", portees = "lecture+ecriture"] = process.argv.slice(2);
if (!/^[a-z0-9-]{2,40}$/.test(nom)) {
  console.error("Nom invalide : minuscules, chiffres et tirets, 2 à 40 caractères.");
  process.exit(1);
}
const jeton = randomBytes(32).toString("base64url");
const empreinte = createHash("sha256").update(jeton, "utf8").digest("hex");

console.log(`\nJeton à donner au client MCP « ${nom} » :\n  ${jeton}\n`);
console.log(`À ajouter dans MCP_JETONS sur Vercel (séparateur « ; ») :\n  ${nom}:${empreinte}:${portees}\n`);
console.log(`Si MCP_SECRET n'existe pas encore :\n  MCP_SECRET=${randomBytes(32).toString("base64url")}\n`);
