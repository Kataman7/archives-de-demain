import type { NextConfig } from "next";

// En-têtes de sécurité appliqués à toutes les réponses.
// La CSP ne restreint pas encore les scripts (animations et polices inline) : elle bloque
// l'intégration du site dans un cadre tiers, les plugins et les formulaires vers l'extérieur.
const entetes = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: entetes }];
  },
};

export default nextConfig;
