import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    setupFiles: [],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    exclude: ["node_modules", "dist", "pkg"],
    reporters: ["default"],
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});
