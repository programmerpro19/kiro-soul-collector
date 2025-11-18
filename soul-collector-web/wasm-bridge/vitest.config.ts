import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    setupFiles: [],
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
    exclude: ["node_modules", "dist", "pkg"],
    reporters: ["default"],
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});
