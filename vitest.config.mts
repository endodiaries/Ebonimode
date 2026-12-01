import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Unit tests for the logic that handles money, stock and payments (npm test). */
export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
  resolve: {
    alias: {
      "@email/templates": r("./supabase/functions/_shared/email/templates.ts"),
      "server-only": r("./tests/stubs/server-only.ts"),
      "@": r("./src"),
    },
  },
});
