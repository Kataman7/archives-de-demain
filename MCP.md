# Brancher une IA sur le musée

« Les Archives de demain » expose un serveur **MCP** (Model Context Protocol) : demandez à Claude, ChatGPT, Copilot ou Cursor de vous faire visiter le musée, et l’IA utilise le site pour répondre.

- **Endpoint** : `https://<adresse-du-musee>/api/mcp` (en local : `http://localhost:3000/api/mcp`)
- **Transport** : Streamable HTTP, spec MCP 2026-07-28, compatible avec les clients 2025
- **Sans jeton** : recherche, lecture des cartels, composition de visites
- **Avec jeton** : proposer une création pour la Réserve 2046 (le jeton de test du jury est fourni avec le rendu)

## Exemples de demandes

> « Compose-moi une visite de 15 minutes sur l’espace. »
> « Qu’est-ce que la vitrine James Webb raconte, et quelle est sa source ? »
> « Imagine une réussite de 2046 sur l’eau et propose-la pour ma Réserve. »

## Les tools

| Tool | Accès | Ce qu’il fait |
|------|-------|---------------|
| `rechercher_archives` | libre | Cherche parmi 49 pièces par mot clé, salle, période ; distingue archives réelles et fictions |
| `lire_vitrine` | libre | Cartel complet, source historique et lien qui ouvre la vitrine animée |
| `composer_visite` | libre | Compose un parcours chronologique et renvoie un lien `/visite` que le site joue avec ses vitrines |
| `proposer_creation_2046` | jeton | Prépare une création ; **le visiteur décide lui même** sur le site de l’exposer dans sa Réserve |

## Brancher un client

**Claude Code**
```bash
claude mcp add --transport http archives https://<adresse>/api/mcp --header "Authorization: Bearer <jeton>"
```

**Claude (web et bureau)** : Réglages, Connecteurs, « Ajouter un connecteur personnalisé », puis l’URL de l’endpoint (accès libre).

**VS Code**, fichier `.vscode/mcp.json`
```json
{ "servers": { "archives": { "type": "http", "url": "https://<adresse>/api/mcp",
  "headers": { "Authorization": "Bearer <jeton>" } } } }
```

**Cursor**, fichier `.cursor/mcp.json`
```json
{ "mcpServers": { "archives": { "url": "https://<adresse>/api/mcp",
  "headers": { "Authorization": "Bearer <jeton>" } } } }
```

**Clients stdio uniquement**
```json
{ "mcpServers": { "archives": { "command": "npx",
  "args": ["-y", "mcp-remote", "https://<adresse>/api/mcp", "--header", "Authorization: Bearer <jeton>"] } } }
```

**Sans IA**, pour inspecter : `npx @modelcontextprotocol/inspector`, puis l’URL de l’endpoint.

**Agents du navigateur (WebMCP)** : les pages du musée publient les trois tools en accès libre aux agents IA intégrés au navigateur. Ils utilisent le site comme un visiteur, sans configuration.

## Sécurité, en bref

- Une IA ne peut rien exposer chez un visiteur : la création n’entre dans la Réserve que par un clic humain, dans le navigateur du visiteur.
- Les liens de visite et de création sont signés (HMAC) : impossible de forger une page qui afficherait un faux message sur le domaine du musée.
- Entrées validées et bornées, champs inconnus refusés, consignes cachées et liens refusés, caractères invisibles retirés.
- Jetons stockés sous forme d’empreinte, limitation de débit, journal d’audit de chaque appel.

Détails et modèle de menace : [docs/defi-cyberg.md](docs/defi-cyberg.md).

## Pour l’équipe

```bash
npm ci
npm run jeton -- jury            # crée un jeton + la ligne MCP_JETONS + un MCP_SECRET
npm run dev
npm run fumee -- http://localhost:3000/api/mcp <jeton>   # vérifie ce que le jury testera
```

Sur Vercel, définir `MCP_SECRET` et `MCP_JETONS` (Settings, Environment Variables). Sans `MCP_SECRET`, la lecture fonctionne mais la composition de visites et les propositions sont désactivées : le serveur échoue fermé.
