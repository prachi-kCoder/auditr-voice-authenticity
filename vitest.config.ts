import { defineConfig } from "vitest/config";
import path from "path";

// Unit tests cover the pure analysis logic in src/lib; no DOM is needed.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
