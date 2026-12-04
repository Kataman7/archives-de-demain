import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup-navigateur.ts"],
    coverage: {
      provider: "v8",
      // LCOV : le format lu par SonarCloud. Tout le code source compte, testé ou non.
      reporter: ["text-summary", "lcov"],
      include: ["app/**", "components/**", "lib/**"],
    },
  },
});
