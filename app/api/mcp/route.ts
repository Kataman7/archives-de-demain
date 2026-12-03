import { creerGestionnaire } from "@/lib/mcp/serveur";

/**
 * Endpoint MCP du musée (Streamable HTTP, spec 2026-07-28 et clients 2025).
 * `?webmcp-script` sert le pont WebMCP chargé par les pages.
 */
const gestionnaire = creerGestionnaire();

export { gestionnaire as GET, gestionnaire as POST };
