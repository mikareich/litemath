import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: ["browser"],
    alias: {
      "@litemath/core": new URL("./packages/core/src/index.ts", import.meta.url).pathname,
    },
  },
  test: {
    environment: "happy-dom",
    include: ["packages/*/test/**/*.{test,spec}.{ts,tsx}"],
  },
});
